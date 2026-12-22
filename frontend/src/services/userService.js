import api from './api'

export const getUsers = async (params = {}) => {
  const response = await api.get('/users', { params })
  return response.data
}

export const getUserStats = async () => {
  const response = await api.get('/users/stats')
  return response.data
}

export const createUser = async (payload) => {
  const response = await api.post('/users', payload)
  return response.data
}

export const updateUserStatus = async (id, isActive) => {
  const response = await api.patch(`/users/${id}/status`, { isActive })
  return response.data
}

export const resetStaffPassword = async (id, payload) => {
  const response = await api.patch(`/users/${id}/reset-password`, payload)
  return response.data
}
