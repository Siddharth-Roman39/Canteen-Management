export const formatCurrency = (amount) => {
  const num = Number(amount)
  if (!Number.isFinite(num)) return '₹0.00'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  }).format(num)
}

export const formatDate = (dateValue) => {
  if (!dateValue) return '—'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

export const formatTokenNumber = (tokenNumber) => {
  if (!tokenNumber) return '—'
  return `#${String(tokenNumber).padStart(3, '0')}`
}

export const formatElapsedTime = (dateValue) => {
  if (!dateValue) return ''
  const diffMs = Date.now() - new Date(dateValue).getTime()
  if (diffMs < 0) return 'Just now'
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  return remMins > 0 ? `${hours}h ${remMins}m ago` : `${hours}h ago`
}

export const resolveAssetUrl = (relativePath, options = {}) => {
  if (!relativePath) return ''

  // Optimize Cloudinary delivery URLs without breaking existing URLs
  if (
    relativePath.startsWith('https://res.cloudinary.com/') &&
    relativePath.includes('/upload/') &&
    !relativePath.includes('/upload/f_auto')
  ) {
    const widthTransform = options.width ? `,w_${options.width},c_limit` : ''
    return relativePath.replace(
      '/upload/',
      `/upload/f_auto,q_auto${widthTransform}/`
    )
  }

  if (
    relativePath.startsWith('http://') ||
    relativePath.startsWith('https://') ||
    relativePath.startsWith('blob:') ||
    relativePath.startsWith('data:')
  ) {
    return relativePath
  }

  const assetBase =
    import.meta.env.VITE_ASSET_URL ||
    (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '')

  const normalizedPath = relativePath.startsWith('/')
    ? relativePath
    : `/${relativePath}`

  return `${assetBase}${normalizedPath}`
}
