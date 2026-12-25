import { validationResult } from 'express-validator'
import Order from '../models/Order.js'
import User from '../models/User.js'
import Payment from '../models/Payment.js'
import {
  validateCartItems,
  createPendingOrder,
  transitionOrderStatus,
  cancelOrderWithRefund,
  getOrderStats
} from '../services/orderService.js'
import {
  emitOrderUpdated,
  emitOrderCancelled
} from '../sockets/socketEvents.js'
import { escapeRegex } from '../utils/escapeRegex.js'

// POST /api/orders/validate-cart
export const validateCart = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await validateCartItems(req.body.items)

    res.status(200).json({
      success: true,
      message: result.valid
        ? 'Cart validated successfully'
        : 'Some items in your cart require attention',
      data: result
    })
  } catch (error) {
    console.error('Validate cart error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to validate cart'
    })
  }
}

// POST /api/orders
export const createOrder = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { items, instructions, idempotencyKey } = req.body

    const order = await createPendingOrder({
      studentId: req.user._id,
      items,
      instructions,
      idempotencyKey
    })

    res.status(201).json({
      success: true,
      message: 'Pending order created successfully',
      data: order
    })
  } catch (error) {
    console.error('Create order error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to create order',
      issues: error.issues || undefined
    })
  }
}

// GET /api/orders/my-orders
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      studentId: req.user._id,
      status: { $ne: 'pending_payment' }
    })
      .populate('paymentId')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()

    res.status(200).json({
      success: true,
      message: 'Orders fetched successfully',
      data: orders
    })
  } catch (error) {
    console.error('Get my orders error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch your orders'
    })
  }
}

// GET /api/orders/stats
export const getOrdersStatistics = async (req, res) => {
  try {
    const stats = await getOrderStats()
    res.status(200).json({
      success: true,
      message: 'Order statistics fetched successfully',
      data: stats
    })
  } catch (error) {
    console.error('Get order stats error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch order statistics'
    })
  }
}

// GET /api/orders (Staff & Admin)
export const getOperationalOrders = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const {
      status = 'active',
      paymentStatus = 'all',
      search = '',
      date = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 20
    } = req.query

    // Never display pending_payment orders in operational kitchen queues
    const filter = {
      status: { $ne: 'pending_payment' }
    }

    if (status === 'active') {
      filter.status = { $in: ['placed', 'preparing', 'prepared'] }
    } else if (status !== 'all') {
      filter.status = status
    }

    if (date) {
      filter.tokenDate = date.replace(/-/g, '')
    } else if (startDate || endDate) {
      filter.tokenDate = {}
      if (startDate) filter.tokenDate.$gte = startDate.replace(/-/g, '')
      if (endDate) filter.tokenDate.$lte = endDate.replace(/-/g, '')
    }

    if (paymentStatus && paymentStatus !== 'all') {
      const matchingPayments = await Payment.find({ status: paymentStatus })
        .select('_id')
        .lean()
      filter.paymentId = { $in: matchingPayments.map((p) => p._id) }
    }

    if (search && search.trim()) {
      const trimmed = search.trim()
      const safeRegex = new RegExp(escapeRegex(trimmed), 'i')
      const orConditions = [{ orderNumber: safeRegex }]

      const numericSearch = Number(trimmed.replace(/^#/, ''))
      if (Number.isInteger(numericSearch) && numericSearch > 0) {
        orConditions.push({ tokenNumber: numericSearch })
      }

      const matchingUsers = await User.find({ name: safeRegex })
        .select('_id')
        .lean()
      if (matchingUsers.length > 0) {
        orConditions.push({
          studentId: { $in: matchingUsers.map((u) => u._id) }
        })
      }

      filter.$or = orConditions
    }

    const isActiveQueue = status === 'active'
    const sortOption = isActiveQueue
      ? { placedAt: 1, createdAt: 1 }
      : { createdAt: -1 }

    const pageNum = Number(page) || 1
    const limitNum = Number(limit) || 20
    const skip = (pageNum - 1) * limitNum

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('studentId', 'name email')
        .populate('paymentId')
        .populate('cancelledBy', 'name role')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter)
    ])

    res.status(200).json({
      success: true,
      message: 'Orders fetched successfully',
      data: {
        orders,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    })
  } catch (error) {
    console.error('Get operational orders error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch orders'
    })
  }
}

// GET /api/orders/:id
export const getOrderById = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const order = await Order.findById(req.params.id)
      .populate('studentId', 'name email')
      .populate('paymentId')
      .populate('cancelledBy', 'name role')
      .populate('statusHistory.updatedBy', 'name role')
      .lean()

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    if (
      req.user.role === 'student' &&
      String(order.studentId?._id || order.studentId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Order fetched successfully',
      data: order
    })
  } catch (error) {
    console.error('Get order by ID error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch order details'
    })
  }
}

// PATCH /api/orders/:id/status
export const updateOrderStatus = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const updatedOrder = await transitionOrderStatus({
      orderId: req.params.id,
      newStatus: req.body.status,
      updatedBy: req.user._id,
      reason: req.body.reason || ''
    })

    emitOrderUpdated(updatedOrder)

    res.status(200).json({
      success: true,
      message: `Order marked as ${req.body.status}`,
      data: updatedOrder
    })
  } catch (error) {
    console.error('Update order status error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to update order status'
    })
  }
}

// PATCH /api/orders/:id/cancel
export const cancelOrder = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { order, payment } = await cancelOrderWithRefund({
      orderId: req.params.id,
      cancelledBy: req.user._id,
      reason: req.body.reason
    })

    emitOrderCancelled(order, payment)

    const refundMessage =
      payment?.refundStatus === 'processed' || payment?.refundStatus === 'refunded'
        ? payment.provider === 'mock'
          ? 'Order cancelled and mock refund processed'
          : 'Order cancelled and refund processed'
        : payment?.refundStatus === 'processing'
        ? 'Order cancelled and refund initiated'
        : payment?.refundStatus === 'failed'
        ? 'Order cancelled; refund request failed and requires retry'
        : payment
        ? 'Order cancelled and refund marked pending'
        : 'Order cancelled successfully'

    res.status(200).json({
      success: true,
      message: refundMessage,
      data: order
    })
  } catch (error) {
    console.error('Cancel order error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to cancel order'
    })
  }
}
