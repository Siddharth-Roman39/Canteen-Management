import { body, param, validationResult } from 'express-validator'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import {
  getActivePaymentConfig,
  createPaymentForOrder,
  verifyRazorpayPayment,
  reconcileRazorpayPaymentStatus,
  confirmMockPayment,
  failMockPayment
} from '../services/paymentService.js'
import {
  emitOrderCreated,
  emitOrderCancelled,
  emitPaymentUpdated
} from '../sockets/socketEvents.js'

export const createPaymentValidator = [
  body('orderId').isMongoId().withMessage('Valid orderId is required')
]

export const verifyPaymentValidator = [
  body('orderId').isMongoId().withMessage('Valid orderId is required'),
  body('razorpay_order_id')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Invalid razorpay_order_id'),
  body('razorpay_payment_id')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('razorpay_payment_id is required'),
  body('razorpay_signature')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('razorpay_signature is required')
]

export const reconcilePaymentValidator = [
  body('orderId').isMongoId().withMessage('Valid orderId is required')
]

export const mockPaymentActionValidator = [
  body('orderId').isMongoId().withMessage('Valid orderId is required'),
  body('paymentId').optional().isMongoId().withMessage('Invalid paymentId')
]

export const orderIdParamValidator = [
  param('orderId').isMongoId().withMessage('Invalid orderId')
]

const emitPostConfirmationEvents = async (result) => {
  if (result.alreadyConfirmed || result.pendingCapture) return

  const populatedOrder = await Order.findById(result.order._id)
    .populate('studentId', 'name email')
    .populate('paymentId')
    .lean()

  if (result.needsRefund) {
    emitOrderCancelled(populatedOrder || result.order, result.payment)
  } else {
    emitOrderCreated(populatedOrder || result.order)
  }

  if (result.payment) {
    emitPaymentUpdated(result.payment)
  }
}

// GET /api/payments/config
export const getPaymentConfig = async (req, res) => {
  try {
    const config = getActivePaymentConfig()
    res.status(200).json({
      success: true,
      message: 'Payment configuration retrieved',
      data: config
    })
  } catch (error) {
    console.error('Get payment config error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to load payment configuration'
    })
  }
}

// POST /api/payments/create
export const createPayment = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await createPaymentForOrder({
      orderId: req.body.orderId,
      studentId: req.user._id,
      student: {
        name: req.user.name,
        email: req.user.email
      }
    })

    res.status(201).json({
      success: true,
      message: 'Payment session created',
      data: result
    })
  } catch (error) {
    console.error('Create payment error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to create payment'
    })
  }
}

// POST /api/payments/verify
export const verifyPayment = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await verifyRazorpayPayment({
      orderId: req.body.orderId,
      razorpayOrderId: req.body.razorpay_order_id || null,
      razorpayPaymentId: req.body.razorpay_payment_id,
      razorpaySignature: req.body.razorpay_signature,
      studentId: req.user._id
    })

    await emitPostConfirmationEvents(result)

    if (result.pendingCapture) {
      return res.status(202).json({
        success: true,
        message:
          'Payment is authorized and awaiting capture confirmation. Please check status shortly.',
        data: result
      })
    }

    if (result.needsRefund) {
      return res.status(409).json({
        success: false,
        message:
          result.reconciliationMessage ||
          'Payment was captured, but the order could not be fulfilled and has been flagged for refund.',
        data: result
      })
    }

    res.status(200).json({
      success: true,
      message: result.alreadyConfirmed
        ? 'Order already confirmed'
        : 'Payment verified and order placed',
      data: result
    })
  } catch (error) {
    console.error('Verify Razorpay payment error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to verify payment'
    })
  }
}

// POST /api/payments/reconcile
export const reconcilePayment = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await reconcileRazorpayPaymentStatus({
      orderId: req.body.orderId,
      studentId: req.user._id
    })

    if (result.order && (result.status === 'placed' || result.needsRefund)) {
      await emitPostConfirmationEvents(result)
    }

    res.status(200).json({
      success: true,
      message:
        result.message ||
        (result.alreadyConfirmed
          ? 'Payment confirmed'
          : 'Payment status checked'),
      data: result
    })
  } catch (error) {
    console.error('Reconcile payment error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to check payment status'
    })
  }
}

// POST /api/payments/mock/confirm
export const confirmMock = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await confirmMockPayment({
      orderId: req.body.orderId,
      paymentId: req.body.paymentId || null,
      studentId: req.user._id
    })

    await emitPostConfirmationEvents(result)

    res.status(200).json({
      success: true,
      message: result.alreadyConfirmed
        ? 'Order already confirmed'
        : 'Payment successful and order placed',
      data: result
    })
  } catch (error) {
    console.error('Confirm mock payment error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Payment confirmation failed'
    })
  }
}

// POST /api/payments/mock/fail
export const failMock = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const result = await failMockPayment({
      orderId: req.body.orderId,
      paymentId: req.body.paymentId || null,
      studentId: req.user._id
    })

    if (result.payment) {
      emitPaymentUpdated(result.payment)
    }

    res.status(200).json({
      success: true,
      message: 'Payment marked as failed',
      data: result
    })
  } catch (error) {
    console.error('Fail mock payment error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to record payment failure'
    })
  }
}

// GET /api/payments/order/:orderId
export const getPaymentByOrderId = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const order = await Order.findById(req.params.orderId).lean()
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    if (
      req.user.role === 'student' &&
      String(order.studentId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    const payments = await Payment.find({ orderId: order._id })
      .sort({ createdAt: -1 })
      .lean()

    res.status(200).json({
      success: true,
      message: 'Payment details fetched successfully',
      data: payments
    })
  } catch (error) {
    console.error('Get payment error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch payment details'
    })
  }
}
