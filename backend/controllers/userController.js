import { validationResult } from 'express-validator'
import User from '../models/User.js'
import { escapeRegex } from '../utils/escapeRegex.js'

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 }
}

const sanitizeUser = (userDoc) => ({
  _id: userDoc._id,
  name: userDoc.name,
  email: userDoc.email,
  role: userDoc.role,
  isActive: userDoc.isActive,
  mustChangePassword: userDoc.mustChangePassword,
  createdAt: userDoc.createdAt,
  updatedAt: userDoc.updatedAt
})

// GET /api/users
export const getUsers = async (req, res) => {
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
      role = 'all',
      status = 'all',
      sort = 'newest',
      page = 1,
      limit = 10
    } = req.query

    const filter = {}

    if (role && role !== 'all') {
      filter.role = role
    }

    if (status === 'active') {
      filter.isActive = true
    } else if (status === 'inactive') {
      filter.isActive = false
    }

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), 'i')
      filter.$or = [{ name: safeRegex }, { email: safeRegex }]
    }

    const sortOption = SORT_MAP[sort] || SORT_MAP.newest
    const pageNum = Number(page) || 1
    const limitNum = Number(limit) || 10
    const skip = (pageNum - 1) * limitNum

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -tokenVersion')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter)
    ])

    res.status(200).json({
      success: true,
      message: 'Users fetched successfully',
      data: {
        users,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        }
      }
    })
  } catch (error) {
    console.error('Get users error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch users'
    })
  }
}

// GET /api/users/stats
export const getUserStats = async (req, res) => {
  try {
    const [
      totalUsers,
      studentCount,
      staffCount,
      adminCount,
      activeStaffCount,
      activeAdminCount
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'staff' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'staff', isActive: true }),
      User.countDocuments({ role: 'admin', isActive: true })
    ])

    res.status(200).json({
      success: true,
      message: 'User statistics fetched successfully',
      data: {
        totalUsers,
        studentCount,
        staffCount,
        adminCount,
        activeStaffCount,
        activeAdminCount
      }
    })
  } catch (error) {
    console.error('Get user stats error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch user statistics'
    })
  }
}

// GET /api/users/:id
export const getUserById = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const user = await User.findById(req.params.id)
      .select('-password -tokenVersion')
      .lean()

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    res.status(200).json({
      success: true,
      message: 'User fetched successfully',
      data: user
    })
  } catch (error) {
    console.error('Get user by ID error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to fetch user'
    })
  }
}

// POST /api/users
export const createUser = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { name, email, role, password } = req.body

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    const newUser = await User.create({
      name: name.trim(),
      email,
      password,
      role,
      isActive: true,
      mustChangePassword: true
    })

    res.status(201).json({
      success: true,
      message: `${role === 'admin' ? 'Admin' : 'Staff'} account created successfully`,
      data: sanitizeUser(newUser)
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    console.error('Create user error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to create user account'
    })
  }
}

// PATCH /api/users/:id/status
export const updateUserStatus = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { id } = req.params
    const { isActive } = req.body

    if (String(req.user._id) === id && !isActive) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account'
      })
    }

    const targetUser = await User.findById(id)
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    if (targetUser.role === 'admin' && !isActive && targetUser.isActive) {
      const otherActiveAdmins = await User.countDocuments({
        role: 'admin',
        isActive: true,
        _id: { $ne: targetUser._id }
      })

      if (otherActiveAdmins === 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot deactivate the last active administrator'
        })
      }
    }

    targetUser.isActive = isActive
    if (!isActive) {
      targetUser.tokenVersion = (targetUser.tokenVersion ?? 0) + 1
    }

    await targetUser.save()

    res.status(200).json({
      success: true,
      message: isActive
        ? 'Account activated successfully'
        : 'Account deactivated successfully',
      data: sanitizeUser(targetUser)
    })
  } catch (error) {
    console.error('Update user status error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to update account status'
    })
  }
}

// PATCH /api/users/:id/reset-password
export const resetStaffPassword = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { id } = req.params
    const { password } = req.body

    const targetUser = await User.findById(id)
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      })
    }

    if (targetUser.role !== 'staff') {
      return res.status(403).json({
        success: false,
        message: 'Password reset is only permitted for staff accounts'
      })
    }

    targetUser.password = password
    targetUser.mustChangePassword = true
    targetUser.tokenVersion = (targetUser.tokenVersion ?? 0) + 1

    await targetUser.save()

    res.status(200).json({
      success: true,
      message: 'Password reset successfully',
      data: sanitizeUser(targetUser)
    })
  } catch (error) {
    console.error('Reset password error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Unable to reset password'
    })
  }
}
