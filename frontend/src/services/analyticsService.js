import api from './api'

export const getAnalyticsOverview = async (params) => {
  const response = await api.get('/analytics/overview', { params })
  return response.data
}

export const getSalesTrend = async (params) => {
  const response = await api.get('/analytics/sales', { params })
  return response.data
}

export const getOrderAnalytics = async (params) => {
  const response = await api.get('/analytics/orders', { params })
  return response.data
}

export const getProductAnalytics = async (params) => {
  const response = await api.get('/analytics/products', { params })
  return response.data
}

export const getPeakHours = async (params) => {
  const response = await api.get('/analytics/peak-hours', { params })
  return response.data
}

export const getFeedbackAnalytics = async (params) => {
  const response = await api.get('/analytics/feedback', { params })
  return response.data
}

export const getUserAnalytics = async (params) => {
  const response = await api.get('/analytics/users', { params })
  return response.data
}

export const exportAnalyticsReport = async (params) => {
  const response = await api.get('/analytics/reports/export', {
    params,
    responseType: 'blob'
  })

  const disposition = response.headers['content-disposition'] || ''
  const match = disposition.match(/filename="?([^"]+)"?/)
  const filename = match
    ? match[1]
    : `canteen-${params.reportType || 'sales'}-report.csv`

  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
