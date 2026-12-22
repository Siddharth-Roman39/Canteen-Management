import Payment from '../models/Payment.js'
import Order from '../models/Order.js'
import Feedback from '../models/Feedback.js'
import { getProductAndCategoryAnalytics } from './analyticsService.js'

const KOLKATA_TZ = 'Asia/Kolkata'

const formatKolkataDateTime = (dateValue) => {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: KOLKATA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date)
}

const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return ''
  let str = String(value)

  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const buildCsv = (headers, rows) => {
  const headerLine = headers.map(escapeCsvCell).join(',')
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','))
  return [headerLine, ...bodyLines].join('\r\n')
}

export const generateReportCsv = async (reportType, range) => {
  const { start, end, startStr, endStr } = range
  const suffix = `${startStr}-to-${endStr}`

  if (reportType === 'sales') {
    const provider =
      (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase() === 'mock'
        ? 'mock'
        : 'razorpay'

    const payments = await Payment.find({
      provider,
      createdAt: { $gte: start, $lte: end }
    })
      .populate('orderId', 'orderNumber')
      .sort({ createdAt: -1 })
      .limit(10000)
      .lean()

    const headers = [
      'Payment Reference',
      'Order Number',
      'Payment Date (IST)',
      'Payment Provider',
      'Payment Amount (INR)',
      'Payment Status',
      'Refund Status',
      'Refund Amount (INR)',
      'Refund Date (IST)'
    ]

    const rows = payments.map((p) => [
      p.providerPaymentId || p.providerOrderId,
      p.orderId?.orderNumber || '',
      formatKolkataDateTime(p.paidAt || p.createdAt),
      p.provider,
      (p.amountPaise / 100).toFixed(2),
      p.status,
      p.refundStatus,
      ((p.refundAmountPaise || 0) / 100).toFixed(2),
      formatKolkataDateTime(p.refundedAt)
    ])

    return {
      filename: `canteen-sales-report-${suffix}.csv`,
      csv: buildCsv(headers, rows)
    }
  }

  if (reportType === 'orders') {
    const orders = await Order.find({
      placedAt: { $gte: start, $lte: end },
      status: { $ne: 'pending_payment' }
    })
      .populate('studentId', 'name')
      .populate('paymentId', 'status')
      .sort({ placedAt: -1 })
      .limit(10000)
      .lean()

    const headers = [
      'Order Number',
      'Token Number',
      'Student Name',
      'Order Date (IST)',
      'Number of Items',
      'Order Amount (INR)',
      'Payment Status',
      'Order Status',
      'Completion Date (IST)',
      'Cancellation Date (IST)',
      'Cancellation Reason'
    ]

    const rows = orders.map((o) => [
      o.orderNumber,
      o.tokenNumber ? `#${String(o.tokenNumber).padStart(3, '0')}` : '',
      o.studentId?.name || 'Student',
      formatKolkataDateTime(o.placedAt || o.createdAt),
      (o.items || []).reduce((sum, i) => sum + i.quantity, 0),
      (o.totalAmountPaise / 100).toFixed(2),
      o.paymentId?.status || '',
      o.status,
      formatKolkataDateTime(o.completedAt),
      formatKolkataDateTime(o.cancelledAt),
      o.cancellationReason || ''
    ])

    return {
      filename: `canteen-orders-report-${suffix}.csv`,
      csv: buildCsv(headers, rows)
    }
  }

  if (reportType === 'products') {
    const { products } = await getProductAndCategoryAnalytics(range)

    const headers = [
      'Menu Item',
      'Category',
      'Quantity Sold',
      'Completed Orders',
      'Fulfilled Sales Amount (INR)',
      'Sales Share (%)'
    ]

    const rows = products.map((p) => [
      p.name,
      p.category,
      p.quantitySold,
      p.orderCount,
      p.totalSales.toFixed(2),
      p.salesSharePercent.toFixed(1)
    ])

    return {
      filename: `canteen-menu-performance-${suffix}.csv`,
      csv: buildCsv(headers, rows)
    }
  }

  if (reportType === 'feedback') {
    const feedback = await Feedback.find({
      createdAt: { $gte: start, $lte: end }
    })
      .sort({ createdAt: -1 })
      .limit(10000)
      .lean()

    const headers = [
      'Submission Date (IST)',
      'Food Quality Rating',
      'Taste Rating',
      'Cleanliness Rating',
      'Service Speed Rating',
      'Overall Experience Rating',
      'Read Status'
    ]

    const rows = feedback.map((f) => [
      formatKolkataDateTime(f.createdAt),
      f.ratings?.foodQuality ?? '',
      f.ratings?.taste ?? '',
      f.ratings?.cleanliness ?? '',
      f.ratings?.serviceSpeed ?? '',
      f.ratings?.overallExperience ?? '',
      f.isRead ? 'Read' : 'Unread'
    ])

    return {
      filename: `canteen-feedback-summary-${suffix}.csv`,
      csv: buildCsv(headers, rows)
    }
  }

  const error = new Error('Invalid reportType')
  error.statusCode = 400
  throw error
}
