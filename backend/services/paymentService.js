import mongoose from 'mongoose'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import MenuItem from '../models/MenuItem.js'
import { allocateDailyToken } from './tokenService.js'
import * as mockPaymentProvider from './payments/mockPaymentProvider.js'
import * as razorpayPaymentProvider from './payments/razorpayPaymentProvider.js'

const REFUND_STATUS_RANK = {
  not_required: 0,
  not_requested: 0,
  pending: 1,
  processing: 2,
  failed: 2,
  processed: 3,
  refunded: 3
}

export const getActiveProviderName = () =>
  (process.env.PAYMENT_PROVIDER || 'mock').trim().toLowerCase()

const getPaymentProvider = () => {
  const providerName = getActiveProviderName()

  if (providerName === 'mock') {
    if (process.env.NODE_ENV === 'production') {
      const error = new Error('Mock payment mode is disabled in production')
      error.statusCode = 403
      throw error
    }
    return { name: 'mock', environment: 'mock', impl: mockPaymentProvider }
  }

  if (providerName === 'razorpay') {
    const publicConfig = razorpayPaymentProvider.getPublicConfig()
    return {
      name: 'razorpay',
      environment: publicConfig.environment,
      keyId: publicConfig.keyId,
      currency: publicConfig.currency,
      impl: razorpayPaymentProvider
    }
  }

  const error = new Error(
    `Payment provider "${providerName}" is not configured`
  )
  error.statusCode = 501
  throw error
}

export const getActivePaymentConfig = () => {
  const provider = getPaymentProvider()
  if (provider.name === 'razorpay') {
    return {
      provider: 'razorpay',
      environment: provider.environment,
      keyId: provider.keyId,
      currency: provider.currency
    }
  }

  return {
    provider: 'mock',
    environment: 'mock',
    currency: 'INR'
  }
}

const buildCheckoutPayload = ({ payment, order, student, providerConfig }) => {
  if (providerConfig.name === 'razorpay') {
    return {
      key: providerConfig.keyId,
      amount: payment.amountPaise,
      currency: payment.currency || 'INR',
      order_id: payment.providerOrderId,
      name: 'College Canteen',
      description: `Canteen Food Order (${order.orderNumber})`,
      prefill: {
        name: student?.name || '',
        email: student?.email || ''
      },
      theme: {
        color: '#D32F2F'
      },
      environment: providerConfig.environment
    }
  }

  return null
}

export const createPaymentForOrder = async ({ orderId, studentId, student = null }) => {
  const providerConfig = getPaymentProvider()
  const { name: providerName, environment, impl } = providerConfig

  const order = await Order.findById(orderId)
  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (String(order.studentId) !== String(studentId)) {
    const error = new Error('Access denied')
    error.statusCode = 403
    throw error
  }

  if (order.status !== 'pending_payment') {
    const error = new Error('Order is no longer awaiting payment')
    error.statusCode = 409
    throw error
  }

  const existingSuccessful = await Payment.findOne({
    orderId: order._id,
    status: 'successful'
  })
  if (existingSuccessful) {
    const error = new Error('Order has already been paid')
    error.statusCode = 409
    throw error
  }

  // Reuse existing pending payment for the same provider and amount to avoid duplicate gateway orders
  const existingPending = await Payment.findOne({
    orderId: order._id,
    provider: providerName,
    status: 'pending'
  }).sort({ createdAt: -1 })

  if (existingPending && existingPending.amountPaise === order.totalAmountPaise) {
    return {
      payment: existingPending,
      order,
      provider: providerName,
      environment: existingPending.environment || environment,
      checkout: buildCheckoutPayload({
        payment: existingPending,
        order,
        student,
        providerConfig
      })
    }
  }

  const providerOrder = await impl.createPaymentOrder({ order })

  const payment = await Payment.create({
    orderId: order._id,
    studentId,
    provider: providerName,
    environment: providerOrder.environment || environment,
    receipt: providerOrder.receipt || order.orderNumber,
    amount: order.totalAmount,
    amountPaise: order.totalAmountPaise,
    currency: providerOrder.currency || 'INR',
    providerOrderId: providerOrder.providerOrderId,
    status: 'pending',
    captureStatus: providerName === 'razorpay' ? 'authorized' : 'not_applicable',
    refundStatus: 'not_required'
  })

  order.paymentId = payment._id
  await order.save()

  return {
    payment,
    order,
    provider: providerName,
    environment: payment.environment,
    checkout: buildCheckoutPayload({
      payment,
      order,
      student,
      providerConfig
    })
  }
}

const checkOrderItemsAvailability = async (order) => {
  const ids = order.items.map((item) => item.menuItemId)
  const dbItems = await MenuItem.find({
    _id: { $in: ids },
    isActive: true
  }).lean()

  const itemMap = new Map(dbItems.map((m) => [String(m._id), m]))

  for (const orderItem of order.items) {
    const dbItem = itemMap.get(String(orderItem.menuItemId))
    if (!dbItem) {
      return {
        ok: false,
        reason: `"${orderItem.name}" is no longer on the menu.`
      }
    }
    if (!dbItem.isAvailable) {
      return {
        ok: false,
        reason: `"${orderItem.name}" is currently unavailable.`
      }
    }
    const currentPaise = Math.round(dbItem.price * 100)
    if (currentPaise !== orderItem.unitPricePaise) {
      return {
        ok: false,
        reason: `Price of "${orderItem.name}" has changed.`
      }
    }
  }

  return { ok: true, reason: '' }
}

const revalidateOrderItemsAvailabilityAndPrice = async (order) => {
  const check = await checkOrderItemsAvailability(order)
  if (!check.ok) {
    const error = new Error(`${check.reason} Please update your cart.`)
    error.statusCode = 409
    throw error
  }
}

export const finalizeCapturedPaymentAndOrder = async ({
  orderId,
  paymentId,
  studentId,
  providerPaymentId,
  amountPaise = null,
  currency = 'INR',
  paidAt,
  confirmationReason
}) => {
  const existingOrder = await Order.findById(orderId)
  if (!existingOrder) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  // If order is already confirmed or cancelled, check for idempotency or excess payment
  if (existingOrder.status !== 'pending_payment') {
    const paid = await Payment.findOne({
      orderId: existingOrder._id,
      status: 'successful'
    })

    if (paid) {
      if (
        providerPaymentId &&
        paid.providerPaymentId &&
        paid.providerPaymentId !== providerPaymentId
      ) {
        const alreadyRecorded = (paid.excessPayments || []).some(
          (ep) => ep.providerPaymentId === providerPaymentId
        )
        if (!alreadyRecorded) {
          paid.excessPayments.push({
            providerPaymentId,
            amountPaise: Number(amountPaise ?? paid.amountPaise),
            currency: String(currency || 'INR').toUpperCase(),
            capturedAt: paidAt || new Date(),
            reconciled: false
          })
          paid.needsReconciliation = true
          await paid.save()
        }
      }

      return {
        order: existingOrder.toObject(),
        payment: paid.toObject(),
        alreadyConfirmed: true,
        needsRefund: Boolean(paid.needsReconciliation)
      }
    }

    // Late captured payment arriving after order was cancelled while unpaid
    if (existingOrder.status === 'cancelled') {
      const now = new Date()
      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: paymentId, status: { $in: ['pending', 'failed'] } },
        {
          $set: {
            status: 'successful',
            captureStatus: 'captured',
            providerPaymentId,
            paidAt: paidAt || now,
            needsReconciliation: true,
            refundStatus: 'pending',
            refundReason: 'Late captured payment received for cancelled order'
          }
        },
        { returnDocument: 'after' }
      )

      return {
        order: existingOrder.toObject(),
        payment: updatedPayment ? updatedPayment.toObject() : null,
        alreadyConfirmed: false,
        needsRefund: true,
        reconciliationMessage:
          'Payment was captured after the order was cancelled and has been flagged for refund.'
      }
    }

    const error = new Error('Order cannot be confirmed in its current state')
    error.statusCode = 409
    throw error
  }

  const availabilityCheck = await checkOrderItemsAvailability(existingOrder)
  const session = await mongoose.startSession()
  let result = null

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        studentId,
        status: 'pending_payment'
      }).session(session)

      if (!order) {
        const refreshed = await Order.findById(orderId).session(session)
        if (refreshed && refreshed.status !== 'pending_payment') {
          const paid = await Payment.findOne({
            orderId: refreshed._id,
            status: 'successful'
          }).session(session)
          if (paid) {
            result = {
              order: refreshed.toObject(),
              payment: paid.toObject(),
              alreadyConfirmed: true,
              needsRefund: Boolean(paid.needsReconciliation)
            }
            return
          }
        }
        const error = new Error('Order is no longer awaiting payment')
        error.statusCode = 409
        throw error
      }

      const now = new Date()

      if (!availabilityCheck.ok) {
        const updatedPayment = await Payment.findOneAndUpdate(
          { _id: paymentId, status: { $in: ['pending', 'failed'] } },
          {
            $set: {
              status: 'successful',
              captureStatus: 'captured',
              providerPaymentId,
              paidAt: paidAt || now,
              needsReconciliation: true,
              refundStatus: 'pending',
              refundReason: `Item unavailable after capture: ${availabilityCheck.reason}`
            }
          },
          { returnDocument: 'after', session }
        )

        const updatedOrder = await Order.findOneAndUpdate(
          { _id: order._id, status: 'pending_payment' },
          {
            $set: {
              status: 'cancelled',
              cancellationReason: `Captured payment requires refund: ${availabilityCheck.reason}`,
              cancelledBy: studentId,
              cancelledAt: now,
              paymentId: updatedPayment ? updatedPayment._id : paymentId
            },
            $push: {
              statusHistory: {
                previousStatus: 'pending_payment',
                newStatus: 'cancelled',
                updatedBy: studentId,
                updatedAt: now,
                reason: `Auto-flagged for refund after capture: ${availabilityCheck.reason}`
              }
            }
          },
          { returnDocument: 'after', session }
        )

        result = {
          order: updatedOrder.toObject(),
          payment: updatedPayment ? updatedPayment.toObject() : null,
          alreadyConfirmed: false,
          needsRefund: true,
          reconciliationMessage: `Payment was captured, but ${availabilityCheck.reason} Your order has been flagged for refund.`
        }
        return
      }

      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: paymentId, status: { $in: ['pending', 'failed'] } },
        {
          $set: {
            status: 'successful',
            captureStatus: 'captured',
            providerPaymentId,
            paidAt: paidAt || now,
            needsReconciliation: false
          }
        },
        { returnDocument: 'after', session }
      )

      if (!updatedPayment) {
        const error = new Error('Payment was already processed')
        error.statusCode = 409
        throw error
      }

      const { tokenNumber, tokenDate } = await allocateDailyToken(session)

      const updatedOrder = await Order.findOneAndUpdate(
        { _id: order._id, status: 'pending_payment' },
        {
          $set: {
            status: 'placed',
            tokenNumber,
            tokenDate,
            placedAt: now,
            paymentId: updatedPayment._id
          },
          $push: {
            statusHistory: {
              previousStatus: 'pending_payment',
              newStatus: 'placed',
              updatedBy: studentId,
              updatedAt: now,
              reason: confirmationReason
            }
          }
        },
        { returnDocument: 'after', session }
      )

      result = {
        order: updatedOrder.toObject(),
        payment: updatedPayment.toObject(),
        alreadyConfirmed: false,
        needsRefund: false
      }
    })
  } finally {
    await session.endSession()
  }

  return result
}

export const verifyRazorpayPayment = async ({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  studentId
}) => {
  const providerConfig = getPaymentProvider()
  if (providerConfig.name !== 'razorpay') {
    const error = new Error('Razorpay payment verification is not active')
    error.statusCode = 403
    throw error
  }

  const order = await Order.findById(orderId)
  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (String(order.studentId) !== String(studentId)) {
    const error = new Error('Access denied')
    error.statusCode = 403
    throw error
  }

  if (order.status !== 'pending_payment') {
    const existingSuccessful = await Payment.findOne({
      orderId: order._id,
      status: 'successful'
    }).lean()

    if (existingSuccessful) {
      return {
        order: order.toObject(),
        payment: existingSuccessful,
        alreadyConfirmed: true,
        needsRefund: Boolean(existingSuccessful.needsReconciliation)
      }
    }
  }

  const storedPayment = await Payment.findOne({
    orderId: order._id,
    provider: 'razorpay'
  }).sort({ createdAt: -1 })

  if (!storedPayment) {
    const error = new Error('No Razorpay payment record found for this order')
    error.statusCode = 404
    throw error
  }

  if (
    razorpayOrderId &&
    String(razorpayOrderId) !== String(storedPayment.providerOrderId)
  ) {
    const error = new Error('Razorpay order ID mismatch')
    error.statusCode = 400
    throw error
  }

  const isSignatureValid = razorpayPaymentProvider.verifyPaymentSignature({
    storedRazorpayOrderId: storedPayment.providerOrderId,
    razorpayPaymentId,
    razorpaySignature
  })

  if (!isSignatureValid) {
    const error = new Error('Invalid payment signature')
    error.statusCode = 400
    throw error
  }

  const paymentDetails = await razorpayPaymentProvider.fetchPaymentDetails(
    razorpayPaymentId
  )

  if (String(paymentDetails.order_id) !== String(storedPayment.providerOrderId)) {
    const error = new Error('Payment does not match the stored order')
    error.statusCode = 400
    throw error
  }

  if (Number(paymentDetails.amount) !== Number(storedPayment.amountPaise)) {
    const error = new Error('Payment amount mismatch')
    error.statusCode = 400
    throw error
  }

  if (String(paymentDetails.currency).toUpperCase() !== 'INR') {
    const error = new Error('Payment currency mismatch')
    error.statusCode = 400
    throw error
  }

  if (paymentDetails.status === 'authorized' && !paymentDetails.captured) {
    storedPayment.providerPaymentId = razorpayPaymentId
    storedPayment.captureStatus = 'authorized'
    await storedPayment.save()

    return {
      order: order.toObject(),
      payment: storedPayment.toObject(),
      pendingCapture: true,
      alreadyConfirmed: false
    }
  }

  if (!razorpayPaymentProvider.isPaymentCaptured(paymentDetails)) {
    if (storedPayment.status !== 'successful') {
      storedPayment.providerPaymentId = razorpayPaymentId
      storedPayment.status = 'failed'
      storedPayment.captureStatus = 'failed'
      storedPayment.failureReason =
        paymentDetails.error_description || 'Payment was not captured'
      await storedPayment.save()
    }

    const error = new Error('Payment was not captured. Please check payment status.')
    error.statusCode = 400
    throw error
  }

  const paidAt = paymentDetails.created_at
    ? new Date(paymentDetails.created_at * 1000)
    : new Date()

  return finalizeCapturedPaymentAndOrder({
    orderId: order._id,
    paymentId: storedPayment._id,
    studentId,
    providerPaymentId: razorpayPaymentId,
    amountPaise: paymentDetails.amount,
    currency: paymentDetails.currency,
    paidAt,
    confirmationReason: 'Razorpay Test Mode payment verified and captured'
  })
}

export const reconcileRazorpayPaymentStatus = async ({ orderId, studentId }) => {
  const providerConfig = getPaymentProvider()
  if (providerConfig.name !== 'razorpay') {
    const error = new Error('Razorpay reconciliation is not active')
    error.statusCode = 403
    throw error
  }

  const order = await Order.findById(orderId)
  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (String(order.studentId) !== String(studentId)) {
    const error = new Error('Access denied')
    error.statusCode = 403
    throw error
  }

  if (order.status !== 'pending_payment') {
    const paid = await Payment.findOne({
      orderId: order._id,
      status: 'successful'
    }).lean()
    return {
      status: order.status,
      order: order.toObject(),
      payment: paid || null,
      alreadyConfirmed: Boolean(paid)
    }
  }

  const storedPayment = await Payment.findOne({
    orderId: order._id,
    provider: 'razorpay'
  }).sort({ createdAt: -1 })

  if (!storedPayment) {
    return {
      status: 'pending_payment',
      order: order.toObject(),
      payment: null,
      message: 'No payment attempt found yet.'
    }
  }

  const gatewayPayments = await razorpayPaymentProvider.fetchOrderPayments(
    storedPayment.providerOrderId
  )

  const capturedPayments = gatewayPayments.filter(
    (p) =>
      razorpayPaymentProvider.isPaymentCaptured(p) &&
      Number(p.amount) === Number(storedPayment.amountPaise) &&
      String(p.currency).toUpperCase() === 'INR'
  )

  if (capturedPayments.length > 0) {
    const primary = capturedPayments[0]
    const paidAt = primary.created_at
      ? new Date(primary.created_at * 1000)
      : new Date()

    const finalized = await finalizeCapturedPaymentAndOrder({
      orderId: order._id,
      paymentId: storedPayment._id,
      studentId,
      providerPaymentId: primary.id,
      amountPaise: primary.amount,
      currency: primary.currency,
      paidAt,
      confirmationReason: 'Razorpay Test Mode payment reconciled and confirmed'
    })

    // Record any extra captured payments safely
    for (let i = 1; i < capturedPayments.length; i++) {
      const extra = capturedPayments[i]
      await finalizeCapturedPaymentAndOrder({
        orderId: order._id,
        paymentId: storedPayment._id,
        studentId,
        providerPaymentId: extra.id,
        amountPaise: extra.amount,
        currency: extra.currency,
        paidAt: extra.created_at ? new Date(extra.created_at * 1000) : new Date(),
        confirmationReason: 'Excess captured payment recorded'
      })
    }

    return {
      status: finalized.order.status,
      ...finalized
    }
  }

  const authorizedPayment = gatewayPayments.find(
    (p) => p.status === 'authorized' && !p.captured
  )
  if (authorizedPayment) {
    storedPayment.providerPaymentId = authorizedPayment.id
    storedPayment.captureStatus = 'authorized'
    await storedPayment.save()

    return {
      status: 'pending_payment',
      pendingCapture: true,
      order: order.toObject(),
      payment: storedPayment.toObject(),
      message: 'Payment is authorized and awaiting capture confirmation.'
    }
  }

  return {
    status: 'pending_payment',
    order: order.toObject(),
    payment: storedPayment.toObject(),
    message: 'No captured payment found yet. You can safely retry payment.'
  }
}

export const applyRefundStatusUpdate = async ({
  paymentId,
  refundStatus,
  refundReference = null,
  refundAmountPaise = null,
  refundReason = null,
  refundError = null,
  refundedAt = null
}) => {
  const payment = await Payment.findById(paymentId)
  if (!payment) return null

  const currentRank = REFUND_STATUS_RANK[payment.refundStatus] ?? 0
  const nextRank = REFUND_STATUS_RANK[refundStatus] ?? 0

  // Prevent out-of-order downgrade of an already processed/refunded refund
  if (currentRank >= 3 && nextRank < 3) {
    return payment.toObject()
  }

  if (nextRank >= currentRank || refundStatus === 'failed') {
    payment.refundStatus = refundStatus
  }
  if (refundReference && !payment.refundReference) {
    payment.refundReference = refundReference
  }
  if (refundAmountPaise !== null && Number.isFinite(refundAmountPaise)) {
    payment.refundAmountPaise = refundAmountPaise
    payment.refundAmount = Number((refundAmountPaise / 100).toFixed(2))
  }
  if (refundReason) {
    payment.refundReason = String(refundReason).slice(0, 300)
  }
  if (refundError) {
    payment.refundError = String(refundError).slice(0, 300)
  }
  if (
    (refundStatus === 'processed' || refundStatus === 'refunded') &&
    !payment.refundedAt
  ) {
    payment.refundedAt = refundedAt || new Date()
  }

  await payment.save()
  return payment.toObject()
}

export const initiateRazorpayRefund = async ({
  paymentId,
  reason = 'Order cancelled'
}) => {
  const payment = await Payment.findById(paymentId)
  if (!payment || payment.provider !== 'razorpay') {
    return payment ? payment.toObject() : null
  }

  if (payment.status !== 'successful' || !payment.providerPaymentId) {
    return payment.toObject()
  }

  if (
    payment.refundStatus === 'processed' ||
    payment.refundStatus === 'refunded'
  ) {
    return payment.toObject()
  }

  const remainingPaise = Math.max(
    0,
    Number(payment.amountPaise) - Number(payment.refundAmountPaise || 0)
  )
  if (remainingPaise <= 0) {
    return payment.toObject()
  }

  const idempotencyKey =
    payment.refundIdempotencyKey || `ref_${payment._id}_${payment.orderId}`

  // Reconcile existing refunds at Razorpay before issuing a new one
  try {
    const existingRefunds = await razorpayPaymentProvider.fetchPaymentRefunds(
      payment.providerPaymentId
    )
    const matched = existingRefunds.find(
      (r) =>
        r.id === payment.refundReference ||
        r.notes?.idempotencyKey === idempotencyKey
    )

    if (matched) {
      const mappedStatus =
        matched.status === 'processed'
          ? 'processed'
          : matched.status === 'failed'
          ? 'failed'
          : 'processing'

      return applyRefundStatusUpdate({
        paymentId: payment._id,
        refundStatus: mappedStatus,
        refundReference: matched.id,
        refundAmountPaise: matched.amount,
        refundReason: reason,
        refundedAt:
          matched.status === 'processed' ? new Date() : null
      })
    }
  } catch (err) {
    console.error('Refund pre-check warning:', err.message)
  }

  // Mark pending/processing before calling gateway so retries reconcile instead of double-refunding
  payment.refundStatus = 'processing'
  payment.refundReason = String(reason).slice(0, 300)
  payment.refundIdempotencyKey = idempotencyKey
  payment.refundRequestedAt = payment.refundRequestedAt || new Date()
  await payment.save()

  try {
    const refund = await razorpayPaymentProvider.createRefund({
      razorpayPaymentId: payment.providerPaymentId,
      amountPaise: remainingPaise,
      reason,
      idempotencyKey
    })

    const mappedStatus =
      refund.status === 'processed'
        ? 'processed'
        : refund.status === 'failed'
        ? 'failed'
        : 'processing'

    return applyRefundStatusUpdate({
      paymentId: payment._id,
      refundStatus: mappedStatus,
      refundReference: refund.id,
      refundAmountPaise: refund.amount,
      refundReason: reason,
      refundedAt: refund.status === 'processed' ? new Date() : null
    })
  } catch (err) {
    console.error('Razorpay refund error:', err.message)
    return applyRefundStatusUpdate({
      paymentId: payment._id,
      refundStatus: 'failed',
      refundError: err.message || 'Refund request failed'
    })
  }
}

export const confirmMockPayment = async ({
  orderId,
  paymentId = null,
  studentId
}) => {
  const { name: providerName, impl } = getPaymentProvider()
  if (providerName !== 'mock') {
    const error = new Error('Mock payment endpoint is not active')
    error.statusCode = 403
    throw error
  }

  const existingOrder = await Order.findById(orderId)
  if (!existingOrder) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (String(existingOrder.studentId) !== String(studentId)) {
    const error = new Error('Access denied')
    error.statusCode = 403
    throw error
  }

  if (existingOrder.status !== 'pending_payment') {
    const existingPayment = await Payment.findOne({
      orderId: existingOrder._id,
      status: 'successful'
    }).lean()

    if (existingPayment) {
      return {
        order: existingOrder.toObject(),
        payment: existingPayment,
        alreadyConfirmed: true
      }
    }

    const error = new Error('Order cannot be paid in its current state')
    error.statusCode = 409
    throw error
  }

  await revalidateOrderItemsAvailabilityAndPrice(existingOrder)

  let payment = await Payment.findOne(
    paymentId
      ? { _id: paymentId, orderId: existingOrder._id, provider: 'mock', status: 'pending' }
      : { orderId: existingOrder._id, provider: 'mock', status: 'pending' }
  ).sort({ createdAt: -1 })

  if (!payment) {
    const providerOrder = await impl.createPaymentOrder({ order: existingOrder })
    payment = await Payment.create({
      orderId: existingOrder._id,
      studentId,
      provider: 'mock',
      environment: 'mock',
      receipt: existingOrder.orderNumber,
      amount: existingOrder.totalAmount,
      amountPaise: existingOrder.totalAmountPaise,
      currency: 'INR',
      providerOrderId: providerOrder.providerOrderId,
      status: 'pending',
      captureStatus: 'not_applicable',
      refundStatus: 'not_required'
    })
  }

  const confirmation = await impl.confirmPayment({ payment })

  return finalizeCapturedPaymentAndOrder({
    orderId: existingOrder._id,
    paymentId: payment._id,
    studentId,
    providerPaymentId: confirmation.providerPaymentId,
    amountPaise: payment.amountPaise,
    currency: 'INR',
    paidAt: confirmation.paidAt,
    confirmationReason: 'Mock payment confirmed'
  })
}

export const failMockPayment = async ({
  orderId,
  paymentId = null,
  studentId
}) => {
  const { name: providerName } = getPaymentProvider()
  if (providerName !== 'mock') {
    const error = new Error('Mock payment endpoint is not active')
    error.statusCode = 403
    throw error
  }

  const order = await Order.findById(orderId)
  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (String(order.studentId) !== String(studentId)) {
    const error = new Error('Access denied')
    error.statusCode = 403
    throw error
  }

  if (order.status !== 'pending_payment') {
    const error = new Error('Cannot fail payment for a non-pending order')
    error.statusCode = 409
    throw error
  }

  const query = paymentId
    ? { _id: paymentId, orderId: order._id, provider: 'mock', status: 'pending' }
    : { orderId: order._id, provider: 'mock', status: 'pending' }

  const payment = await Payment.findOneAndUpdate(
    query,
    { $set: { status: 'failed', captureStatus: 'failed' } },
    { sort: { createdAt: -1 }, returnDocument: 'after' }
  )

  return { order: order.toObject(), payment: payment ? payment.toObject() : null }
}

export const refundPaymentIfPaid = async ({
  orderId,
  reason = 'Order cancelled',
  session = null
}) => {
  const findQuery = Payment.findOne({ orderId, status: 'successful' })
  if (session) {
    findQuery.session(session)
  }

  const payment = await findQuery
  if (!payment) {
    return null
  }

  if (
    payment.refundStatus === 'refunded' ||
    payment.refundStatus === 'processed'
  ) {
    return payment.toObject()
  }

  if (payment.provider === 'mock') {
    const refundData = await mockPaymentProvider.refundPayment({ payment })
    const options = { returnDocument: 'after' }
    if (session) options.session = session

    const updated = await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        refundStatus: { $in: ['not_requested', 'not_required', 'pending'] }
      },
      {
        $set: {
          ...refundData,
          refundStatus: 'processed',
          refundReason: String(reason).slice(0, 300),
          refundRequestedAt: new Date()
        }
      },
      options
    )

    return updated ? updated.toObject() : payment.toObject()
  }

  // For Razorpay payments, mark pending inside transaction; external API refund call runs after commit
  const options = { returnDocument: 'after' }
  if (session) options.session = session

  const updated = await Payment.findOneAndUpdate(
    {
      _id: payment._id,
      refundStatus: { $in: ['not_requested', 'not_required'] }
    },
    {
      $set: {
        refundStatus: 'pending',
        refundReason: String(reason).slice(0, 300),
        refundRequestedAt: new Date()
      }
    },
    options
  )

  return updated ? updated.toObject() : payment.toObject()
}
