import crypto from 'crypto'

const assertDevelopmentMockAllowed = () => {
  if (process.env.NODE_ENV === 'production') {
    const error = new Error(
      'Mock payment provider is disabled in production environment'
    )
    error.statusCode = 403
    throw error
  }
}

export const createPaymentOrder = async ({ order }) => {
  assertDevelopmentMockAllowed()

  return {
    provider: 'mock',
    providerOrderId: `mock_order_${order.orderNumber}_${crypto
      .randomUUID()
      .slice(0, 8)}`
  }
}

export const confirmPayment = async () => {
  assertDevelopmentMockAllowed()

  return {
    providerPaymentId: `mock_pay_${Date.now()}_${crypto
      .randomUUID()
      .slice(0, 8)}`,
    paidAt: new Date()
  }
}

export const refundPayment = async ({ payment }) => {
  assertDevelopmentMockAllowed()

  return {
    refundStatus: 'refunded',
    refundAmount: payment.amount,
    refundAmountPaise: payment.amountPaise,
    refundReference: `mock_ref_${Date.now()}_${crypto
      .randomUUID()
      .slice(0, 8)}`,
    refundedAt: new Date()
  }
}
