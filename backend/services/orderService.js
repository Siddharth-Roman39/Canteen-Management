import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import MenuItem from '../models/MenuItem.js'
import { generateOrderNumber, getKolkataDateString } from './tokenService.js'
import {
  refundPaymentIfPaid,
  initiateRazorpayRefund
} from './paymentService.js'

const MAX_ITEM_QUANTITY = 20

const ALLOWED_TRANSITIONS = {
  placed: 'preparing',
  preparing: 'prepared',
  prepared: 'completed'
}

const CANCELLABLE_STATUSES = [
  'pending_payment',
  'placed',
  'preparing',
  'prepared'
]

export const validateCartItems = async (rawItems = []) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const error = new Error('Your cart is empty')
    error.statusCode = 400
    throw error
  }

  // Merge duplicate menuItemIds if any
  const mergedMap = new Map()
  for (const entry of rawItems) {
    const id = String(entry.menuItemId || '').trim()
    const qty = Number(entry.quantity)
    if (!mongoose.Types.ObjectId.isValid(id)) {
      const error = new Error('Invalid menu item in cart')
      error.statusCode = 400
      throw error
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_ITEM_QUANTITY) {
      const error = new Error(
        `Quantity for each item must be between 1 and ${MAX_ITEM_QUANTITY}`
      )
      error.statusCode = 400
      throw error
    }

    const existing = mergedMap.get(id)
    if (existing) {
      const combinedQty = existing.quantity + qty
      if (combinedQty > MAX_ITEM_QUANTITY) {
        const error = new Error(
          `Maximum ${MAX_ITEM_QUANTITY} units allowed per menu item`
        )
        error.statusCode = 400
        throw error
      }
      existing.quantity = combinedQty
    } else {
      mergedMap.set(id, {
        menuItemId: id,
        quantity: qty,
        clientPrice:
          entry.unitPrice !== undefined ? Number(entry.unitPrice) : null
      })
    }
  }

  const ids = Array.from(mergedMap.keys())
  const dbItems = await MenuItem.find({ _id: { $in: ids } }).lean()
  const dbMap = new Map(dbItems.map((item) => [String(item._id), item]))

  const issues = []
  const validatedItems = []
  let subtotalPaise = 0
  let totalQuantity = 0

  for (const [id, entry] of mergedMap.entries()) {
    const dbItem = dbMap.get(id)
    if (!dbItem || !dbItem.isActive) {
      issues.push({
        menuItemId: id,
        type: 'deleted',
        message: 'This item has been removed from the menu.'
      })
      continue
    }

    if (!dbItem.isAvailable) {
      issues.push({
        menuItemId: id,
        name: dbItem.name,
        type: 'unavailable',
        message: `"${dbItem.name}" is currently unavailable.`
      })
      continue
    }

    const unitPricePaise = Math.round(Number(dbItem.price) * 100)
    const unitPrice = Number((unitPricePaise / 100).toFixed(2))
    const itemTotalPaise = unitPricePaise * entry.quantity
    const itemTotal = Number((itemTotalPaise / 100).toFixed(2))

    if (
      entry.clientPrice !== null &&
      Number.isFinite(entry.clientPrice) &&
      Math.round(entry.clientPrice * 100) !== unitPricePaise
    ) {
      issues.push({
        menuItemId: id,
        name: dbItem.name,
        type: 'price_changed',
        oldPrice: entry.clientPrice,
        newPrice: unitPrice,
        message: `Price of "${dbItem.name}" changed from ₹${entry.clientPrice} to ₹${unitPrice}.`
      })
    }

    subtotalPaise += itemTotalPaise
    totalQuantity += entry.quantity

    validatedItems.push({
      menuItemId: dbItem._id,
      name: dbItem.name,
      description: dbItem.description || '',
      category: dbItem.category,
      imageUrl: dbItem.imageUrl || '',
      unitPrice,
      unitPricePaise,
      quantity: entry.quantity,
      itemTotal,
      itemTotalPaise
    })
  }

  const hasBlockingIssues = issues.some(
    (issue) => issue.type === 'deleted' || issue.type === 'unavailable'
  )

  return {
    valid: issues.length === 0,
    hasBlockingIssues,
    issues,
    items: validatedItems,
    totalQuantity,
    subtotalPaise,
    subtotal: Number((subtotalPaise / 100).toFixed(2)),
    totalAmountPaise: subtotalPaise,
    totalAmount: Number((subtotalPaise / 100).toFixed(2))
  }
}

export const createPendingOrder = async ({
  studentId,
  items,
  instructions = '',
  idempotencyKey = null
}) => {
  if (idempotencyKey) {
    const existing = await Order.findOne({
      studentId,
      idempotencyKey
    }).lean()
    if (existing) {
      return existing
    }
  }

  const validation = await validateCartItems(items)
  if (validation.hasBlockingIssues || validation.items.length === 0) {
    const firstIssue = validation.issues[0]
    const error = new Error(
      firstIssue?.message || 'Some items in your cart are unavailable'
    )
    error.statusCode = 409
    error.issues = validation.issues
    throw error
  }

  const orderNumber = await generateOrderNumber()

  try {
    const order = await Order.create({
      studentId,
      orderNumber,
      items: validation.items,
      subtotal: validation.subtotal,
      subtotalPaise: validation.subtotalPaise,
      totalAmount: validation.totalAmount,
      totalAmountPaise: validation.totalAmountPaise,
      instructions: String(instructions || '').trim(),
      status: 'pending_payment',
      idempotencyKey: idempotencyKey || null
    })

    return order.toObject()
  } catch (error) {
    if (error.code === 11000 && idempotencyKey) {
      const existing = await Order.findOne({
        studentId,
        idempotencyKey
      }).lean()
      if (existing) return existing
    }
    throw error
  }
}

export const transitionOrderStatus = async ({
  orderId,
  newStatus,
  updatedBy,
  reason = ''
}) => {
  const expectedPrev = Object.keys(ALLOWED_TRANSITIONS).find(
    (prev) => ALLOWED_TRANSITIONS[prev] === newStatus
  )

  if (!expectedPrev) {
    const error = new Error(`Invalid target status "${newStatus}"`)
    error.statusCode = 400
    throw error
  }

  const existing = await Order.findById(orderId).lean()
  if (!existing) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (existing.status !== expectedPrev) {
    const error = new Error(
      `Cannot transition order from "${existing.status}" to "${newStatus}". It may have already been updated.`
    )
    error.statusCode = 409
    throw error
  }

  const now = new Date()
  const updateFields = {
    status: newStatus
  }

  if (newStatus === 'completed') {
    updateFields.completedAt = now
    updateFields.billNumber = existing.billNumber || `BILL-${existing.orderNumber}`
  }

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: expectedPrev },
    {
      $set: updateFields,
      $push: {
        statusHistory: {
          previousStatus: expectedPrev,
          newStatus,
          updatedBy,
          updatedAt: now,
          reason: String(reason || '').trim()
        }
      }
    },
    { returnDocument: 'after' }
  )
    .populate('studentId', 'name email')
    .populate('paymentId')
    .lean()

  if (!updated) {
    const error = new Error(
      'Order status was updated concurrently by another user. Please refresh.'
    )
    error.statusCode = 409
    throw error
  }

  return updated
}

export const cancelOrderWithRefund = async ({
  orderId,
  cancelledBy,
  reason
}) => {
  const trimmedReason = String(reason || '').trim()
  if (!trimmedReason || trimmedReason.length < 3) {
    const error = new Error('Cancellation reason is required')
    error.statusCode = 400
    throw error
  }

  const existing = await Order.findById(orderId).lean()
  if (!existing) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (!CANCELLABLE_STATUSES.includes(existing.status)) {
    const error = new Error(
      `Order with status "${existing.status}" cannot be cancelled`
    )
    error.statusCode = 409
    throw error
  }

  const session = await mongoose.startSession()
  let cancelledOrder = null
  let refundPayment = null

  try {
    await session.withTransaction(async () => {
      const now = new Date()
      const updated = await Order.findOneAndUpdate(
        {
          _id: orderId,
          status: { $in: CANCELLABLE_STATUSES }
        },
        {
          $set: {
            status: 'cancelled',
            cancellationReason: trimmedReason,
            cancelledBy,
            cancelledAt: now
          },
          $push: {
            statusHistory: {
              previousStatus: existing.status,
              newStatus: 'cancelled',
              updatedBy: cancelledBy,
              updatedAt: now,
              reason: trimmedReason
            }
          }
        },
        { returnDocument: 'after', session }
      )

      if (!updated) {
        const error = new Error(
          'Order could not be cancelled because its status changed concurrently'
        )
        error.statusCode = 409
        throw error
      }

      refundPayment = await refundPaymentIfPaid({
        orderId: updated._id,
        reason: trimmedReason,
        session
      })

      cancelledOrder = await Order.findById(updated._id)
        .populate('studentId', 'name email')
        .populate('paymentId')
        .session(session)
        .lean()
    })
  } finally {
    await session.endSession()
  }

  // Trigger real Razorpay refund API outside the MongoDB transaction
  if (
    refundPayment &&
    refundPayment.provider === 'razorpay' &&
    refundPayment.refundStatus === 'pending'
  ) {
    refundPayment = await initiateRazorpayRefund({
      paymentId: refundPayment._id,
      reason: trimmedReason
    })
    cancelledOrder = await Order.findById(orderId)
      .populate('studentId', 'name email')
      .populate('paymentId')
      .lean()
  }

  return { order: cancelledOrder, payment: refundPayment }
}

export const getOrderStats = async () => {
  const todayStr = getKolkataDateString()

  const [
    todayPlaced,
    todayPreparing,
    todayPrepared,
    todayCompleted,
    todayCancelled,
    totalOrdersAllTime,
    activeOrdersAllTime,
    completedOrdersAllTime,
    cancelledOrdersAllTime,
    todayPaymentsAgg
  ] = await Promise.all([
    Order.countDocuments({ tokenDate: todayStr, status: 'placed' }),
    Order.countDocuments({ tokenDate: todayStr, status: 'preparing' }),
    Order.countDocuments({ tokenDate: todayStr, status: 'prepared' }),
    Order.countDocuments({ tokenDate: todayStr, status: 'completed' }),
    Order.countDocuments({ tokenDate: todayStr, status: 'cancelled' }),
    Order.countDocuments({ status: { $ne: 'pending_payment' } }),
    Order.countDocuments({
      status: { $in: ['placed', 'preparing', 'prepared'] }
    }),
    Order.countDocuments({ status: 'completed' }),
    Order.countDocuments({ status: 'cancelled' }),
    Payment.aggregate([
      {
        $match: {
          status: 'successful',
          paidAt: { $ne: null }
        }
      },
      {
        $lookup: {
          from: 'orders',
          localField: 'orderId',
          foreignField: '_id',
          as: 'order'
        }
      },
      { $unwind: '$order' },
      { $match: { 'order.tokenDate': todayStr } },
      {
        $group: {
          _id: null,
          grossPaise: { $sum: '$amountPaise' },
          refundedPaise: {
            $sum: {
              $cond: [
                { $eq: ['$refundStatus', 'refunded'] },
                '$refundAmountPaise',
                0
              ]
            }
          }
        }
      }
    ])
  ])

  const todayOrdersTotal =
    todayPlaced +
    todayPreparing +
    todayPrepared +
    todayCompleted +
    todayCancelled

  const grossPaise = todayPaymentsAgg[0]?.grossPaise || 0
  const refundedPaise = todayPaymentsAgg[0]?.refundedPaise || 0
  const netPaise = Math.max(0, grossPaise - refundedPaise)

  return {
    todayDate: todayStr,
    today: {
      total: todayOrdersTotal,
      placed: todayPlaced,
      preparing: todayPreparing,
      prepared: todayPrepared,
      completed: todayCompleted,
      cancelled: todayCancelled,
      grossConfirmedAmount: Number((grossPaise / 100).toFixed(2)),
      refundedAmount: Number((refundedPaise / 100).toFixed(2)),
      netConfirmedAmount: Number((netPaise / 100).toFixed(2))
    },
    overall: {
      total: totalOrdersAllTime,
      active: activeOrdersAllTime,
      completed: completedOrdersAllTime,
      cancelled: cancelledOrdersAllTime
    }
  }
}
