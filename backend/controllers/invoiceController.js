import { param, validationResult } from 'express-validator'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import { generateOrderInvoicePdf } from '../services/invoiceService.js'

export const invoiceOrderIdValidator = [
  param('orderId').isMongoId().withMessage('Invalid order ID')
]

// GET /api/invoices/:orderId
export const downloadInvoice = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const order = await Order.findById(req.params.orderId)
      .populate('studentId', 'name email')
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

    if (order.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Bills are only available for completed orders'
      })
    }

    const payment = await Payment.findOne({
      orderId: order._id,
      status: 'successful'
    }).lean()

    const pdfBuffer = await generateOrderInvoicePdf(order, payment)
    const filename = `${order.billNumber || `BILL-${order.orderNumber}`}.pdf`

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    )
    res.setHeader('Content-Length', pdfBuffer.length)

    res.status(200).send(pdfBuffer)
  } catch (error) {
    console.error('Download invoice error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to generate bill PDF'
    })
  }
}
