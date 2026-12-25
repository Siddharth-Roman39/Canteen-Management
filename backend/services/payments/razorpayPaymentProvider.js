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

export const fetchPaymentRefunds = async (razorpayPaymentId) => {
  const client = getRazorpayClient()
  const response = await client.payments.fetchMultipleRefund(razorpayPaymentId)
  return response?.items || []
}

export const fetchRefundDetails = async (razorpayRefundId) => {
  const client = getRazorpayClient()
  return client.refunds.fetch(razorpayRefundId)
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

export const verifyWebhookSignature = ({ rawBody, signature }) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!webhookSecret) {
    const error = new Error('RAZORPAY_WEBHOOK_SECRET is not configured')
    error.statusCode = 500
    throw error
  }

  if (!rawBody || !signature) {
    return false
  }

  const bodyBuffer = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(String(rawBody), 'utf8')

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(bodyBuffer)
    .digest('hex')

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8')
  const receivedBuffer = Buffer.from(String(signature), 'utf8')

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

export const createRefund = async ({
  razorpayPaymentId,
  amountPaise,
  reason = '',
  idempotencyKey = null
}) => {
  const client = getRazorpayClient()
  const payload = {
    amount: Number(amountPaise),
    speed: 'normal',
    notes: {
      reason: String(reason || 'Order cancelled').slice(0, 200),
      ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).slice(0, 120) } : {})
    }
  }

  const refund = await client.payments.refund(razorpayPaymentId, payload)
  return refund
}
