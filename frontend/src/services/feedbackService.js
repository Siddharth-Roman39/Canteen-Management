import api from './api'

export const submitFeedback = async (payload) => {
  const response = await api.post('/feedback', payload)
  return response.data
}

export const getFeedbackList = async (params = {}) => {
  const response = await api.get('/feedback', { params })
  return response.data
}

export const getFeedbackStats = async () => {
  const response = await api.get('/feedback/stats')
  return response.data
}

export const markFeedbackRead = async (id) => {
  const response = await api.patch(`/feedback/${id}/read`)
  return response.data
}
