import Announcement from '../models/Announcement.js'

export const buildVisibleAnnouncementFilter = (extra = {}) => {
  const now = new Date()
  return {
    isActive: true,
    isPublished: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    ...extra
  }
}

export const getAnnouncementStats = async () => {
  const [totalActive, publishedCount, unpublishedCount, highPriorityCount] =
    await Promise.all([
      Announcement.countDocuments({ isActive: true }),
      Announcement.countDocuments({ isActive: true, isPublished: true }),
      Announcement.countDocuments({ isActive: true, isPublished: false }),
      Announcement.countDocuments({ isActive: true, priority: 'high' })
    ])

  return {
    totalActive,
    publishedCount,
    unpublishedCount,
    highPriorityCount
  }
}

export const PRIORITY_SORT_WEIGHT = {
  high: 1,
  medium: 2,
  low: 3
}

export const sortAnnouncementsByPriority = (items = []) => {
  return [...items].sort((a, b) => {
    const wa = PRIORITY_SORT_WEIGHT[a.priority] || 4
    const wb = PRIORITY_SORT_WEIGHT[b.priority] || 4
    if (wa !== wb) return wa - wb
    const da = new Date(a.publishedAt || a.createdAt).getTime()
    const db = new Date(b.publishedAt || b.createdAt).getTime()
    return db - da
  })
}
