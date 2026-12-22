import api from './api'

export const MENU_CATEGORIES = [
  'Snacks',
  'Main Course',
  'Beverages',
  'Desserts'
]

export const getMenuItems = async (params = {}) => {
  const response = await api.get('/menu', { params })
  return response.data
}

export const getMenuStats = async () => {
  const response = await api.get('/menu/stats')
  return response.data
}

export const getMenuItemById = async (id) => {
  const response = await api.get(`/menu/${id}`)
  return response.data
}

export const createMenuItem = async (formData) => {
  const response = await api.post('/menu', formData)
  return response.data
}

export const updateMenuItem = async (id, formData) => {
  const response = await api.put(`/menu/${id}`, formData)
  return response.data
}

export const deleteMenuItem = async (id) => {
  const response = await api.delete(`/menu/${id}`)
  return response.data
}

export const updateMenuAvailability = async (id, isAvailable) => {
  const response = await api.patch(`/menu/${id}/availability`, { isAvailable })
  return response.data
}
