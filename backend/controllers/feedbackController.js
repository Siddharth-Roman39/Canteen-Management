import { validationResult } from 'express-validator'
import Feedback from '../models/Feedback.js'
import User from '../models/User.js'
import { getFeedbackStats } from '../services/feedbackService.js'
import {
  emitFeedbackCreated,
  emitFeedbackRead,
  emitFeedbackStatsUpdated
} from '../sockets/socketEvents.js'
import { escapeRegex } from '../utils/escapeRegex.js'

// POST /api/feedback (Student)
export const submitFeedback = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { ratings, suggestions = '' } = req.body

    const feedback = await Feedback.create({
      studentId: req.user._id,
      ratings: {
        foodQuality: Number(ratings.foodQuality),
        taste: Number(ratings.taste),
        cleanliness: Number(ratings.cleanliness),
        serviceSpeed: Number(ratings.serviceSpeed),
        overallExperience: Number(ratings.overallExperience)
      },
      suggestions: String(suggestions).trim(),
      isRead: false
    })

    const populated = await Feedback.findById(feedback._id)
      .populate('studentId', 'name')
      .lean()

    const stats = await getFeedbackStats()
    emitFeedbackCreated(populated)
    emitFeedbackStatsUpdated(stats)

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: { id: feedback._id }
    })
  } catch (error) {
    console.error('Submit feedback error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to submit feedback'
    })
  }
}

// GET /api/feedback (Staff, Admin)
export const getFeedbackList = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const {
      status = 'unread',
      search = '',
      rating = 'all',
      sort = 'newest',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 12
    } = req.query

    // Staff only sees unread inbox; Admin can query read/all for historical review
    const effectiveStatus = req.user.role === 'admin' ? status : 'unread'

    const filter = {}
    if (effectiveStatus === 'unread') filter.isRead = false
    else if (effectiveStatus === 'read') filter.isRead = true

    if (rating && rating !== 'all') {
      filter['ratings.overallExperience'] = Number(rating)
    }

    if (startDate || endDate) {
      filter.createdAt = {}
      if (startDate) {
        filter.createdAt.$gte = new Date(`${startDate}T00:00:00+05:30`)
      }
      if (endDate) {
        filter.createdAt.$lte = new Date(`${endDate}T23:59:59.999+05:30`)
      }
    }

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), 'i')
      const matchingUsers = await User.find({ name: safeRegex })
        .select('_id')
        .lean()

      const orConditions = [{ suggestions: safeRegex }]
      if (matchingUsers.length > 0) {
        orConditions.push({
          studentId: { $in: matchingUsers.map((u) => u._id) }
        })
      }
      filter.$or = orConditions
    }

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 }
    const pageNum = Number(page) || 1
    const limitNum = Number(limit) || 12
    const skip = (pageNum - 1) * limitNum

    const [items, total] = await Promise.all([
      Feedback.find(filter)
        .populate('studentId', 'name')
        .populate('readBy', 'name role')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Feedback.countDocuments(filter)
    ])

    res.status(200).json({
      success: true,
      message: 'Feedback fetched successfully',
      data: {
        items,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    })
  } catch (error) {
    console.error('Get feedback error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch feedback'
    })
  }
}

// GET /api/feedback/stats (Staff, Admin)
export const getFeedbackStatistics = async (req, res) => {
  try {
    const stats = await getFeedbackStats()
    res.status(200).json({
      success: true,
      message: 'Feedback statistics fetched successfully',
      data: stats
    })
  } catch (error) {
    console.error('Get feedback stats error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch feedback statistics'
    })
  }
}

// PATCH /api/feedback/:id/read (Staff, Admin)
export const markFeedbackAsRead = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const now = new Date()
    const updated = await Feedback.findOneAndUpdate(
      { _id: req.params.id, isRead: false },
      {
        $set: {
          isRead: true,
          readBy: req.user._id,
          readAt: now
        }
      },
      { returnDocument: 'after' }
    ).lean()

    if (!updated) {
      const exists = await Feedback.findById(req.params.id).lean()
      if (!exists) {
        return res.status(404).json({
          success: false,
          message: 'Feedback not found'
        })
      }

      const stats = await getFeedbackStats()
      return res.status(200).json({
        success: true,
        message: 'Feedback was already marked as read',
        data: { feedback: exists, stats, alreadyRead: true }
      })
    }

    const stats = await getFeedbackStats()
    emitFeedbackRead({ _id: updated._id, readAt: now })
    emitFeedbackStatsUpdated(stats)

    res.status(200).json({
      success: true,
      message: 'Feedback marked as read',
      data: { feedback: updated, stats, alreadyRead: false }
    })
  } catch (error) {
    console.error('Mark feedback read error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to mark feedback as read'
    })
  }
}
