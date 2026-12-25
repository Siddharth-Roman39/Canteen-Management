import express from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  getPaymentConfig,
  createPayment,
  verifyPayment,
  reconcilePayment,
  confirmMock,
  failMock,
  getPaymentByOrderId,
  createPaymentValidator,
  verifyPaymentValidator,
  reconcilePaymentValidator,
  mockPaymentActionValidator,
  orderIdParamValidator
} from '../controllers/paymentController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

const paymentActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many payment requests. Please try again later.'
  }
})

router.use(protect)

router.get('/config', authorize('student'), getPaymentConfig)

router.post(
  '/create',
  paymentActionLimiter,
  authorize('student'),
  createPaymentValidator,
  createPayment
)

router.post(
  '/verify',
  paymentActionLimiter,
  authorize('student'),
  verifyPaymentValidator,
  verifyPayment
)

router.post(
  '/reconcile',
  paymentActionLimiter,
  authorize('student'),
  reconcilePaymentValidator,
  reconcilePayment
)

router.post(
  '/mock/confirm',
  paymentActionLimiter,
  authorize('student'),
  mockPaymentActionValidator,
  confirmMock
)

router.post(
  '/mock/fail',
  paymentActionLimiter,
  authorize('student'),
  mockPaymentActionValidator,
  failMock
)

router.get(
  '/order/:orderId',
  authorize('student', 'admin'),
  orderIdParamValidator,
  getPaymentByOrderId
)

export default router
