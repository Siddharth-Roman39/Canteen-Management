import MenuItem, { MENU_CATEGORIES } from '../models/MenuItem.js'
import User from '../models/User.js'
import Order from '../models/Order.js'
import Feedback from '../models/Feedback.js'
import Announcement from '../models/Announcement.js'
import { getOrderStats } from '../services/orderService.js'
import { getFeedbackStats } from '../services/feedbackService.js'
import {
  buildVisibleAnnouncementFilter,
  sortAnnouncementsByPriority
} from '../services/announcementService.js'
import {
  resolveDateRange,
  getSalesTrend,
  getProductAndCategoryAnalytics
} from '../services/analyticsService.js'

// GET /api/dashboard/student
export const getStudentDashboard = async (req, res) => {
  try {
    const [
      availableItems,
      recentItems,
      totalAvailable,
      categoryCounts,
      activeOrders,
      recentHistory,
      rawAnnouncements
    ] = await Promise.all([
      MenuItem.find({ isActive: true, isAvailable: true })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      MenuItem.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
      MenuItem.countDocuments({ isActive: true, isAvailable: true }),
      MenuItem.aggregate([
        { $match: { isActive: true, isAvailable: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Order.find({
        studentId: req.user._id,
        status: { $in: ['placed', 'preparing', 'prepared'] }
      })
        .populate('paymentId')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Order.find({
        studentId: req.user._id,
        status: { $in: ['completed', 'cancelled'] }
      })
        .populate('paymentId')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Announcement.find(buildVisibleAnnouncementFilter())
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(20)
        .lean()
    ])

    const categories = MENU_CATEGORIES.map((category) => {
      const found = categoryCounts.find((c) => c._id === category)
      return {
        name: category,
        availableCount: found ? found.count : 0
      }
    })

    const announcements = sortAnnouncementsByPriority(rawAnnouncements).slice(
      0,
      4
    )

    res.status(200).json({
      success: true,
      message: 'Student dashboard fetched successfully',
      data: {
        totalAvailable,
        categories,
        availableItems,
        recentItems,
        orderSummary: {
          activeCount: activeOrders.length,
          latestStatus: activeOrders[0]?.status || null,
          activeOrders,
          recentHistory
        },
        announcements
      }
    })
  } catch (error) {
    console.error('Student dashboard error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to load student dashboard'
    })
  }
}

// GET /api/dashboard/staff
export const getStaffDashboard = async (req, res) => {
  try {
    const [
      totalActive,
      availableCount,
      unavailableCount,
      recentItems,
      orderStats,
      recentOrders,
      readyForPickup,
      feedbackStats,
      recentUnreadFeedback,
      rawAnnouncements
    ] = await Promise.all([
      MenuItem.countDocuments({ isActive: true }),
      MenuItem.countDocuments({ isActive: true, isAvailable: true }),
      MenuItem.countDocuments({ isActive: true, isAvailable: false }),
      MenuItem.find({ isActive: true })
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
      getOrderStats(),
      Order.find({
        status: { $in: ['placed', 'preparing', 'prepared'] }
      })
        .populate('studentId', 'name email')
        .sort({ placedAt: 1, createdAt: 1 })
        .limit(5)
        .lean(),
      Order.find({ status: 'prepared' })
        .populate('studentId', 'name email')
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      getFeedbackStats(),
      Feedback.find({ isRead: false })
        .populate('studentId', 'name')
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
      Announcement.find(buildVisibleAnnouncementFilter())
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(10)
        .lean()
    ])

    const announcements = sortAnnouncementsByPriority(rawAnnouncements).slice(
      0,
      3
    )

    res.status(200).json({
      success: true,
      message: 'Staff dashboard fetched successfully',
      data: {
        menuStats: {
          totalActive,
          availableCount,
          unavailableCount
        },
        recentItems,
        orderStats,
        recentOrders,
        readyForPickup,
        feedbackSummary: {
          unreadCount: feedbackStats.unreadCount,
          avgOverallExperience: feedbackStats.averages.overallExperience,
          recentUnread: recentUnreadFeedback
        },
        announcements
      }
    })
  } catch (error) {
    console.error('Staff dashboard error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to load staff dashboard'
    })
  }
}

// GET /api/dashboard/admin
export const getAdminDashboard = async (req, res) => {
  try {
    const last7Range = resolveDateRange({ period: 'last_7_days' })

    const [
      totalStudents,
      activeStaff,
      activeAdmins,
      totalActiveMenu,
      availableMenu,
      unavailableMenu,
      recentMenuItems,
      recentUsers,
      categoryCounts,
      orderStats,
      recentOrders,
      feedbackStats,
      recentFeedback,
      recentAnnouncements,
      revenueTrend,
      productAnalytics
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'staff', isActive: true }),
      User.countDocuments({ role: 'admin', isActive: true }),
      MenuItem.countDocuments({ isActive: true }),
      MenuItem.countDocuments({ isActive: true, isAvailable: true }),
      MenuItem.countDocuments({ isActive: true, isAvailable: false }),
      MenuItem.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      User.find({})
        .select('-password -tokenVersion')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      MenuItem.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      getOrderStats(),
      Order.find({ status: { $ne: 'pending_payment' } })
        .populate('studentId', 'name email')
        .populate('paymentId')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      getFeedbackStats(),
      Feedback.find({})
        .populate('studentId', 'name')
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
      Announcement.find({ isActive: true })
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
      getSalesTrend(last7Range),
      getProductAndCategoryAnalytics(last7Range)
    ])

    const menuByCategory = MENU_CATEGORIES.reduce((acc, cat) => {
      const found = categoryCounts.find((c) => c._id === cat)
      acc[cat] = found ? found.count : 0
      return acc
    }, {})

    res.status(200).json({
      success: true,
      message: 'Admin dashboard fetched successfully',
      data: {
        userStats: {
          totalStudents,
          activeStaff,
          activeAdmins
        },
        menuStats: {
          totalActive: totalActiveMenu,
          availableCount: availableMenu,
          unavailableCount: unavailableMenu,
          byCategory: menuByCategory
        },
        recentMenuItems,
        recentUsers,
        orderStats,
        recentOrders,
        feedbackStats,
        recentFeedback,
        recentAnnouncements,
        revenueTrend,
        bestSelling: (productAnalytics.bestSelling || []).slice(0, 5)
      }
    })
  } catch (error) {
    console.error('Admin dashboard error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to load admin dashboard'
    })
  }
}
