import express from 'express'
import {
  validateCart,
  createOrder,
  getMyOrders,
  getOrdersStatistics,
  getOperationalOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder
} from '../controllers/orderController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import {
  orderIdParamValidator,
  validateCartValidator,
  createOrderValidator,
  listOrdersQueryValidator,
  updateOrderStatusValidator,
  cancelOrderValidator
} from '../validators/orderValidator.js'

const router = express.Router()

router.use(protect)

router.post(
  '/validate-cart',
  authorize('student'),
  validateCartValidator,
  validateCart
)

router.post(
  '/',
  authorize('student'),
  createOrderValidator,
  createOrder
)

router.get('/my-orders', authorize('student'), getMyOrders)

router.get('/stats', authorize('staff', 'admin'), getOrdersStatistics)

router.get(
  '/',
  authorize('staff', 'admin'),
  listOrdersQueryValidator,
  getOperationalOrders
)

router.get(
  '/:id',
  authorize('student', 'staff', 'admin'),
  orderIdParamValidator,
  getOrderById
)

router.patch(
  '/:id/status',
  authorize('staff', 'admin'),
  orderIdParamValidator,
  updateOrderStatusValidator,
  updateOrderStatus
)

router.patch(
  '/:id/cancel',
  authorize('staff', 'admin'),
  orderIdParamValidator,
  cancelOrderValidator,
  cancelOrder
)

export default router
