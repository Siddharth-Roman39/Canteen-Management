import { validationResult } from 'express-validator'
import MenuItem, { MENU_CATEGORIES } from '../models/MenuItem.js'
import {
  uploadMenuImageAsset,
  deleteMenuImageIfUnused
} from '../services/imageStorageService.js'
import {
  emitMenuUpdated,
  emitMenuAvailabilityUpdated
} from '../sockets/socketEvents.js'
import { escapeRegex } from '../utils/escapeRegex.js'

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 }
}

const parseBoolean = (value, defaultValue = true) => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    if (value.toLowerCase() === 'true') return true
    if (value.toLowerCase() === 'false') return false
  }
  return defaultValue
}

// GET /api/menu
export const getMenuItems = async (req, res) => {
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
      category = 'all',
      availability = 'all',
      sort = 'newest',
      page = 1,
      limit = 50
    } = req.query

    const filter = { isActive: true }

    if (category && category !== 'all') {
      filter.category = category
    }

    if (availability === 'available' || availability === 'true') {
      filter.isAvailable = true
    } else if (availability === 'unavailable' || availability === 'false') {
      filter.isAvailable = false
    }

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), 'i')
      filter.$or = [{ name: safeRegex }, { description: safeRegex }]
    }

    const sortOption = SORT_MAP[sort] || SORT_MAP.newest
    const pageNum = Number(page) || 1
    const limitNum = Number(limit) || 50
    const skip = (pageNum - 1) * limitNum

    const [items, total] = await Promise.all([
      MenuItem.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      MenuItem.countDocuments(filter)
    ])

    res.status(200).json({
      success: true,
      message: 'Menu items fetched successfully',
      data: {
        items,
        categories: MENU_CATEGORIES,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    })
  } catch (error) {
    console.error('Get menu items error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch menu items'
    })
  }
}

// GET /api/menu/stats
export const getMenuStats = async (req, res) => {
  try {
    const [totalActive, availableCount, unavailableCount, categoryCounts] =
      await Promise.all([
        MenuItem.countDocuments({ isActive: true }),
        MenuItem.countDocuments({ isActive: true, isAvailable: true }),
        MenuItem.countDocuments({ isActive: true, isAvailable: false }),
        MenuItem.aggregate([
          { $match: { isActive: true } },
          { $group: { _id: '$category', count: { $sum: 1 } } }
        ])
      ])

    const byCategory = MENU_CATEGORIES.reduce((acc, cat) => {
      const found = categoryCounts.find((c) => c._id === cat)
      acc[cat] = found ? found.count : 0
      return acc
    }, {})

    res.status(200).json({
      success: true,
      message: 'Menu statistics fetched successfully',
      data: {
        totalActive,
        availableCount,
        unavailableCount,
        byCategory
      }
    })
  } catch (error) {
    console.error('Get menu stats error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch menu statistics'
    })
  }
}

// GET /api/menu/:id
export const getMenuItemById = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const item = await MenuItem.findOne({
      _id: req.params.id,
      isActive: true
    }).lean()

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Menu item fetched successfully',
      data: item
    })
  } catch (error) {
    console.error('Get menu item error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch menu item'
    })
  }
}

// POST /api/menu
export const createMenuItem = async (req, res) => {
  let uploadedAsset = null

  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Menu item image is required'
      })
    }

    uploadedAsset = await uploadMenuImageAsset(req.file)

    const { name, description, price, category, isAvailable } = req.body

    const menuItem = await MenuItem.create({
      name: name.trim(),
      description: description.trim(),
      price: Number(price),
      category,
      imageUrl: uploadedAsset.imageUrl,
      imagePublicId: uploadedAsset.imagePublicId,
      isAvailable: parseBoolean(isAvailable, true),
      isActive: true,
      createdBy: req.user._id,
      updatedBy: req.user._id
    })

    emitMenuUpdated(menuItem)

    res.status(201).json({
      success: true,
      message: 'Menu item created successfully',
      data: menuItem
    })
  } catch (error) {
    if (uploadedAsset) {
      await deleteMenuImageIfUnused(uploadedAsset)
    }

    console.error('Create menu item error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to create menu item'
    })
  }
}

// PUT /api/menu/:id
export const updateMenuItem = async (req, res) => {
  let newlyUploadedAsset = null

  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const menuItem = await MenuItem.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      })
    }

    const previousAsset = {
      imageUrl: menuItem.imageUrl,
      imagePublicId: menuItem.imagePublicId
    }

    if (req.file) {
      newlyUploadedAsset = await uploadMenuImageAsset(req.file)
      menuItem.imageUrl = newlyUploadedAsset.imageUrl
      menuItem.imagePublicId = newlyUploadedAsset.imagePublicId
    }

    const { name, description, price, category, isAvailable } = req.body

    menuItem.name = name.trim()
    menuItem.description = description.trim()
    menuItem.price = Number(price)
    menuItem.category = category
    if (isAvailable !== undefined) {
      menuItem.isAvailable = parseBoolean(isAvailable, menuItem.isAvailable)
    }
    menuItem.updatedBy = req.user._id

    await menuItem.save()

    if (newlyUploadedAsset) {
      await deleteMenuImageIfUnused(previousAsset, menuItem._id)
    }

    emitMenuUpdated(menuItem)

    res.status(200).json({
      success: true,
      message: 'Menu item updated successfully',
      data: menuItem
    })
  } catch (error) {
    if (newlyUploadedAsset) {
      await deleteMenuImageIfUnused(newlyUploadedAsset)
    }

    console.error('Update menu item error:', error.message)
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Unable to update menu item'
    })
  }
}

// DELETE /api/menu/:id (Soft delete)
export const deleteMenuItem = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const menuItem = await MenuItem.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      })
    }

    menuItem.isActive = false
    menuItem.updatedBy = req.user._id
    await menuItem.save()

    emitMenuUpdated(menuItem)

    res.status(200).json({
      success: true,
      message: 'Menu item removed successfully',
      data: { id: menuItem._id }
    })
  } catch (error) {
    console.error('Delete menu item error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to remove menu item'
    })
  }
}

// PATCH /api/menu/:id/availability
export const updateMenuItemAvailability = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const menuItem = await MenuItem.findOne({
      _id: req.params.id,
      isActive: true
    })

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      })
    }

    menuItem.isAvailable = req.body.isAvailable
    menuItem.updatedBy = req.user._id
    await menuItem.save()

    emitMenuAvailabilityUpdated(menuItem)

    res.status(200).json({
      success: true,
      message: 'Availability updated successfully',
      data: menuItem
    })
  } catch (error) {
    console.error('Update availability error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to update availability'
    })
  }
}
