import crypto from 'crypto'
import {
  getRazorpayClient,
  getRazorpayConfig
} from '../../config/razorpay.js'

export const getPublicConfig = () => {
  const { keyId, currency, environment } = getRazorpayConfig()
  return {
    keyId,
    currency,
    environment
  }
}

export const createPaymentOrder = async ({ order }) => {
  const client = getRazorpayClient()
  const { currency, environment } = getRazorpayConfig()

  const amountPaise = Number(order.totalAmountPaise)
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    const error = new Error('Invalid order amount in paise')
    error.statusCode = 400
    throw error
  }

  const receipt = String(order.orderNumber).slice(0, 40)

  const razorpayOrder = await client.orders.create({
    amount: amountPaise,
    currency,
    receipt,
    notes: {
      internalOrderId: String(order._id),
      orderNumber: String(order.orderNumber)
    }
  })

  return {
    provider: 'razorpay',
    environment,
    currency,
    receipt,
    providerOrderId: razorpayOrder.id,
    amountPaise: razorpayOrder.amount
  }
}

export const fetchPaymentOrder = async (razorpayOrderId) => {
  const client = getRazorpayClient()
  return client.orders.fetch(razorpayOrderId)
}

export const fetchOrderPayments = async (razorpayOrderId) => {
  const client = getRazorpayClient()
  const response = await client.orders.fetchPayments(razorpayOrderId)
  return response?.items || []
}

export const fetchPaymentDetails = async (razorpayPaymentId) => {
  const client = getRazorpayClient()
  return client.payments.fetch(razorpayPaymentId)
}

export const verifyPaymentSignature = ({
  storedRazorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  if (!storedRazorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false
  }

  const { keySecret } = getRazorpayConfig()
  const payload = `${storedRazorpayOrderId}|${razorpayPaymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(payload)
    .digest('hex')

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8')
  const receivedBuffer = Buffer.from(String(razorpaySignature), 'utf8')

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
}

export const isPaymentCaptured = (paymentDetails) => {
  return (
    paymentDetails?.status === 'captured' &&
    Boolean(paymentDetails?.captured)
  )
}

// Placeholder for future Razorpay webhook & refund integration
export const refundPayment = async () => {
  const error = new Error(
    'Real Razorpay refund processing is not yet implemented'
  )
  error.statusCode = 501
  throw error
}
