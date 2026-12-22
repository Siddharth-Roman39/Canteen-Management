import express from 'express'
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

router.use(protect)

router.get('/config', authorize('student'), getPaymentConfig)

router.post(
  '/create',
  authorize('student'),
  createPaymentValidator,
  createPayment
)

router.post(
  '/verify',
  authorize('student'),
  verifyPaymentValidator,
  verifyPayment
)

router.post(
  '/reconcile',
  authorize('student'),
  reconcilePaymentValidator,
  reconcilePayment
)

router.post(
  '/mock/confirm',
  authorize('student'),
  mockPaymentActionValidator,
  confirmMock
)

router.post(
  '/mock/fail',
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
