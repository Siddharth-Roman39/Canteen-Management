import api from './api'

export const validateCart = async (items) => {
  const response = await api.post('/orders/validate-cart', { items })
  return response.data
}

export const createOrder = async (payload) => {
  const response = await api.post('/orders', payload)
  return response.data
}

export const getMyOrders = async () => {
  const response = await api.get('/orders/my-orders')
  return response.data
}

export const getOperationalOrders = async (params = {}) => {
  const response = await api.get('/orders', { params })
  return response.data
}

export const getOrderStats = async () => {
  const response = await api.get('/orders/stats')
  return response.data
}

export const getOrderById = async (id) => {
  const response = await api.get(`/orders/${id}`)
  return response.data
}

export const updateOrderStatus = async (id, status, reason = '') => {
  const response = await api.patch(`/orders/${id}/status`, { status, reason })
  return response.data
}

export const cancelOrder = async (id, reason) => {
  const response = await api.patch(`/orders/${id}/cancel`, { reason })
  return response.data
}
