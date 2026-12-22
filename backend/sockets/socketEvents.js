import { getIO } from './socketServer.js'

const getStudentIdString = (order) => {
  if (!order?.studentId) return null
  return typeof order.studentId === 'object'
    ? String(order.studentId._id || order.studentId)
    : String(order.studentId)
}

export const emitOrderCreated = (order) => {
  const io = getIO()
  if (!io || !order) return

  io.to('role:staff').to('role:admin').emit('order:created', order)

  const studentId = getStudentIdString(order)
  if (studentId) {
    io.to(`user:${studentId}`).emit('order:created', order)
  }
}

export const emitOrderUpdated = (order) => {
  const io = getIO()
  if (!io || !order) return

  io.to('role:staff').to('role:admin').emit('order:updated', order)

  const studentId = getStudentIdString(order)
  if (studentId) {
    io.to(`user:${studentId}`).emit('order:updated', order)
  }
}

export const emitOrderCancelled = (order, payment = null) => {
  const io = getIO()
  if (!io || !order) return

  io.to('role:staff').to('role:admin').emit('order:cancelled', order)

  const studentId = getStudentIdString(order)
  if (studentId) {
    io.to(`user:${studentId}`).emit('order:cancelled', order)
  }

  if (payment) {
    io.to('role:admin').emit('refund:updated', payment)
    if (studentId) {
      io.to(`user:${studentId}`).emit('refund:updated', payment)
    }
  }
}

export const emitPaymentUpdated = (payment) => {
  const io = getIO()
  if (!io || !payment) return

  io.to('role:admin').emit('payment:updated', payment)
  if (payment.studentId) {
    io.to(`user:${String(payment.studentId)}`).emit('payment:updated', payment)
  }
}

export const emitMenuUpdated = (menuItem) => {
  const io = getIO()
  if (!io || !menuItem) return
  io.to('authenticated:menu').emit('menu:updated', menuItem)
}

export const emitMenuAvailabilityUpdated = (menuItem) => {
  const io = getIO()
  if (!io || !menuItem) return
  io.to('authenticated:menu').emit('menu:availability-updated', menuItem)
}

// Feedback Events (Staff & Admin only)
export const emitFeedbackCreated = (feedback) => {
  const io = getIO()
  if (!io || !feedback) return
  io.to('role:staff').to('role:admin').emit('feedback:created', feedback)
}

export const emitFeedbackRead = (payload) => {
  const io = getIO()
  if (!io || !payload) return
  io.to('role:staff').to('role:admin').emit('feedback:read', payload)
}

export const emitFeedbackStatsUpdated = (stats) => {
  const io = getIO()
  if (!io || !stats) return
  io.to('role:staff').to('role:admin').emit('feedback:stats-updated', stats)
}

// Announcement Events
export const emitAnnouncementCreated = (announcement) => {
  const io = getIO()
  if (!io || !announcement) return

  io.to('role:admin').emit('announcement:created', announcement)

  if (announcement.isActive && announcement.isPublished) {
    io.to('role:staff').emit('announcement:created', announcement)
    const isExpired =
      announcement.expiresAt &&
      new Date(announcement.expiresAt).getTime() <= Date.now()
    if (!isExpired) {
      io.to('authenticated:menu').emit('announcement:published', announcement)
    }
  }
}

export const emitAnnouncementUpdated = (announcement) => {
  const io = getIO()
  if (!io || !announcement) return

  io.to('role:admin').emit('announcement:updated', announcement)

  if (announcement.isActive && announcement.isPublished) {
    io.to('role:staff').emit('announcement:updated', announcement)
    io.to('authenticated:menu').emit('announcement:updated', announcement)
  } else {
    io.to('authenticated:menu').emit('announcement:unpublished', {
      _id: announcement._id
    })
  }
}

export const emitAnnouncementPublished = (announcement) => {
  const io = getIO()
  if (!io || !announcement) return

  io.to('role:admin').emit('announcement:published', announcement)
  io.to('role:staff').emit('announcement:published', announcement)
  const isExpired =
    announcement.expiresAt &&
    new Date(announcement.expiresAt).getTime() <= Date.now()
  if (!isExpired) {
    io.to('authenticated:menu').emit('announcement:published', announcement)
  }
}

export const emitAnnouncementUnpublished = (announcementId) => {
  const io = getIO()
  if (!io || !announcementId) return
  const payload = { _id: announcementId }
  io.to('role:admin').emit('announcement:unpublished', payload)
  io.to('role:staff').emit('announcement:unpublished', payload)
  io.to('authenticated:menu').emit('announcement:unpublished', payload)
}

export const emitAnnouncementDeleted = (announcementId) => {
  const io = getIO()
  if (!io || !announcementId) return
  const payload = { _id: announcementId }
  io.to('role:admin').emit('announcement:deleted', payload)
  io.to('role:staff').emit('announcement:deleted', payload)
  io.to('authenticated:menu').emit('announcement:deleted', payload)
}
