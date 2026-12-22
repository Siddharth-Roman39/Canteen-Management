import express from 'express'
import {
  overview,
  sales,
  orders,
  products,
  categories,
  peakHours,
  feedback,
  users,
  exportReport
} from '../controllers/analyticsController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect, authorize('admin'))

router.get('/overview', overview)
router.get('/sales', sales)
router.get('/orders', orders)
router.get('/products', products)
router.get('/categories', categories)
router.get('/peak-hours', peakHours)
router.get('/feedback', feedback)
router.get('/users', users)
router.get('/reports/export', exportReport)

export default router
