import api from './api'

export const ANNOUNCEMENT_PRIORITIES = [
  { value: 'low', label: 'Low Priority' },
  { value: 'medium', label: 'Medium Priority' },
  { value: 'high', label: 'High Priority' }
]

export const getAnnouncements = async (params = {}) => {
  const response = await api.get('/announcements', { params })
  return response.data
}

export const getAnnouncementStats = async () => {
  const response = await api.get('/announcements/stats')
  return response.data
}

export const getAnnouncementById = async (id) => {
  const response = await api.get(`/announcements/${id}`)
  return response.data
}

export const createAnnouncement = async (formData) => {
  const response = await api.post('/announcements', formData)
  return response.data
}

export const updateAnnouncement = async (id, formData) => {
  const response = await api.put(`/announcements/${id}`, formData)
  return response.data
}

export const toggleAnnouncementPublish = async (id, isPublished) => {
  const response = await api.patch(`/announcements/${id}/publish`, {
    isPublished
  })
  return response.data
}

export const deleteAnnouncement = async (id) => {
  const response = await api.delete(`/announcements/${id}`)
  return response.data
}
