import api from './api'

export const getPaymentConfig = async () => {
  const response = await api.get('/payments/config')
  return response.data
}

export const createPayment = async (orderId) => {
  const response = await api.post('/payments/create', { orderId })
  return response.data
}

export const verifyRazorpayPayment = async (payload) => {
  const response = await api.post('/payments/verify', payload)
  return response.data
}

export const reconcilePayment = async (orderId) => {
  const response = await api.post('/payments/reconcile', { orderId })
  return response.data
}

export const confirmMockPayment = async (orderId, paymentId = null) => {
  const response = await api.post('/payments/mock/confirm', {
    orderId,
    paymentId
  })
  return response.data
}

export const failMockPayment = async (orderId, paymentId = null) => {
  const response = await api.post('/payments/mock/fail', {
    orderId,
    paymentId
  })
  return response.data
}

export const getPaymentByOrderId = async (orderId) => {
  const response = await api.get(`/payments/order/${orderId}`)
  return response.data
}
