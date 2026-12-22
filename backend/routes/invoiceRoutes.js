import express from 'express'
import {
  downloadInvoice,
  invoiceOrderIdValidator
} from '../controllers/invoiceController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect)

router.get(
  '/:orderId',
  authorize('student', 'admin'),
  invoiceOrderIdValidator,
  downloadInvoice
)

export default router
