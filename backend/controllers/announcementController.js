import { validationResult } from 'express-validator'
import Announcement from '../models/Announcement.js'
import {
  buildVisibleAnnouncementFilter,
  getAnnouncementStats,
  sortAnnouncementsByPriority
} from '../services/announcementService.js'
import {
  uploadAnnouncementImageAsset,
  deleteAnnouncementImageIfUnused
} from '../services/imageStorageService.js'
import {
  emitAnnouncementCreated,
  emitAnnouncementUpdated,
  emitAnnouncementPublished,
  emitAnnouncementUnpublished,
  emitAnnouncementDeleted
} from '../sockets/socketEvents.js'
import { escapeRegex } from '../utils/escapeRegex.js'

const parseBoolean = (val, fallback = true) => {
  if (typeof val === 'boolean') return val
  if (typeof val === 'string') {
    if (val.toLowerCase() === 'true') return true
    if (val.toLowerCase() === 'false') return false
  }
  return fallback
}

// GET /api/announcements
export const getAnnouncements = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const {
      search = '',
      priority = 'all',
      status = 'all',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 50
    } = req.query

    let filter = { isActive: true }

    if (req.user.role === 'admin') {
      if (status === 'published') filter.isPublished = true
      else if (status === 'unpublished') filter.isPublished = false
    } else {
      // Students and Staff only see active, published, non-expired announcements
      filter = buildVisibleAnnouncementFilter()
    }

    if (priority && priority !== 'all') {
      filter.priority = priority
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
      filter.$and = filter.$and || []
      filter.$and.push({
        $or: [{ title: safeRegex }, { description: safeRegex }]
      })
    }

    const items = await Announcement.find(filter)
      .populate('createdBy', 'name role')
      .sort({ publishedAt: -1, createdAt: -1 })
      .lean()

    const sorted = sortAnnouncementsByPriority(items)
    const pageNum = Number(page) || 1
    const limitNum = Number(limit) || 50
    const total = sorted.length
    const pagedItems = sorted.slice((pageNum - 1) * limitNum, pageNum * limitNum)

    res.status(200).json({
      success: true,
      message: 'Announcements fetched successfully',
      data: {
        items: pagedItems,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    })
  } catch (error) {
    console.error('Get announcements error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch announcements'
    })
  }
}

// GET /api/announcements/stats (Admin)
export const getAnnouncementStatistics = async (req, res) => {
  try {
    const stats = await getAnnouncementStats()
    res.status(200).json({
      success: true,
      message: 'Announcement statistics fetched successfully',
      data: stats
    })
  } catch (error) {
    console.error('Get announcement stats error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch announcement statistics'
    })
  }
}

// GET /api/announcements/:id
export const getAnnouncementById = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const filter =
      req.user.role === 'admin'
        ? { _id: req.params.id, isActive: true }
        : buildVisibleAnnouncementFilter({ _id: req.params.id })

    const announcement = await Announcement.findOne(filter)
      .populate('createdBy', 'name role')
      .lean()

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Announcement fetched successfully',
      data: announcement
    })
  } catch (error) {
    console.error('Get announcement error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch announcement'
    })
  }
}

// POST /api/announcements (Staff, Admin)
export const createAnnouncement = async (req, res) => {
  let uploadedAsset = null

  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    if (req.file) {
      uploadedAsset = await uploadAnnouncementImageAsset(req.file)
    }

    const { title, description, priority, isPublished, expiresAt } = req.body

    // Staff announcements are always published immediately
    const finalPublished =
      req.user.role === 'admin' ? parseBoolean(isPublished, true) : true

    const parsedExpiry = expiresAt ? new Date(expiresAt) : null
    if (parsedExpiry && Number.isNaN(parsedExpiry.getTime())) {
      if (uploadedAsset) await deleteAnnouncementImageIfUnused(uploadedAsset)
      return res.status(400).json({
        success: false,
        message: 'Invalid expiry date'
      })
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      description: description.trim(),
      priority,
      imageUrl: uploadedAsset ? uploadedAsset.imageUrl : '',
      imagePublicId: uploadedAsset ? uploadedAsset.imagePublicId : null,
      isPublished: finalPublished,
      isActive: true,
      publishedAt: finalPublished ? new Date() : null,
      expiresAt: parsedExpiry,
      createdBy: req.user._id,
      updatedBy: req.user._id
    })

    const populated = await Announcement.findById(announcement._id)
      .populate('createdBy', 'name role')
      .lean()

    emitAnnouncementCreated(populated)

    res.status(201).json({
      success: true,
      message: finalPublished
        ? 'Announcement published successfully'
        : 'Announcement saved as draft',
      data: populated
    })
  } catch (error) {
    if (uploadedAsset) {
      await deleteAnnouncementImageIfUnused(uploadedAsset)
    }

    console.error('Create announcement error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to create announcement'
    })
  }
}

// PUT /api/announcements/:id (Admin)
export const updateAnnouncement = async (req, res) => {
  let newlyUploadedAsset = null

  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found'
      })
    }

    const previousAsset = {
      imageUrl: announcement.imageUrl,
      imagePublicId: announcement.imagePublicId
    }
    let imageChanged = false

    if (req.file) {
      newlyUploadedAsset = await uploadAnnouncementImageAsset(req.file)
      announcement.imageUrl = newlyUploadedAsset.imageUrl
      announcement.imagePublicId = newlyUploadedAsset.imagePublicId
      imageChanged = true
    } else if (req.body.removeImage === 'true') {
      announcement.imageUrl = ''
      announcement.imagePublicId = null
      imageChanged = true
    }

    const { title, description, priority, isPublished, expiresAt } = req.body

    announcement.title = title.trim()
    announcement.description = description.trim()
    announcement.priority = priority
    if (isPublished !== undefined) {
      const nextPublished = parseBoolean(isPublished, announcement.isPublished)
      if (nextPublished && !announcement.isPublished) {
        announcement.publishedAt = new Date()
      }
      announcement.isPublished = nextPublished
    }
    if (expiresAt !== undefined) {
      announcement.expiresAt = expiresAt ? new Date(expiresAt) : null
    }
    announcement.updatedBy = req.user._id

    await announcement.save()

    if (imageChanged && (previousAsset.imagePublicId || previousAsset.imageUrl)) {
      await deleteAnnouncementImageIfUnused(previousAsset, announcement._id)
    }

    const populated = await Announcement.findById(announcement._id)
      .populate('createdBy', 'name role')
      .lean()

    emitAnnouncementUpdated(populated)

    res.status(200).json({
      success: true,
      message: 'Announcement updated successfully',
      data: populated
    })
  } catch (error) {
    if (newlyUploadedAsset) {
      await deleteAnnouncementImageIfUnused(newlyUploadedAsset)
    }

    console.error('Update announcement error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to update announcement'
    })
  }
}

// PATCH /api/announcements/:id/publish (Admin)
export const toggleAnnouncementPublish = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found'
      })
    }

    const { isPublished } = req.body
    announcement.isPublished = isPublished
    if (isPublished) {
      announcement.publishedAt = new Date()
    }
    announcement.updatedBy = req.user._id
    await announcement.save()

    const populated = await Announcement.findById(announcement._id)
      .populate('createdBy', 'name role')
      .lean()

    if (isPublished) {
      emitAnnouncementPublished(populated)
    } else {
      emitAnnouncementUnpublished(announcement._id)
    }

    res.status(200).json({
      success: true,
      message: isPublished
        ? 'Announcement published successfully'
        : 'Announcement unpublished successfully',
      data: populated
    })
  } catch (error) {
    console.error('Toggle publish error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to update publication status'
    })
  }
}

// DELETE /api/announcements/:id (Admin soft delete)
export const deleteAnnouncement = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const announcement = await Announcement.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found'
      })
    }

    announcement.isActive = false
    announcement.updatedBy = req.user._id
    await announcement.save()

    emitAnnouncementDeleted(announcement._id)

    res.status(200).json({
      success: true,
      message: 'Announcement deleted successfully',
      data: { id: announcement._id }
    })
  } catch (error) {
    console.error('Delete announcement error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to delete announcement'
    })
  }
}
