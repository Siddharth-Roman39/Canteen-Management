import User from '../models/User.js'
import generateToken from '../utils/generateToken.js'
import { validationResult } from 'express-validator'

// Student Registration
export const register = async (req, res) => {
  try {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { name, email, password } = req.body

    const existingUser = await User.findOne({
      email
    })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'student'
    })

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    })

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    console.error(error.message)

    res.status(500).json({
      success: false,
      message: 'Registration failed'
    })
  }
}

// Common Login
export const login = async (req, res) => {
  try {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { email, password, role } = req.body

    const user = await User.findOne({
      email
    }).select('+password')

    if (
      !user ||
      !(await user.comparePassword(password))
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    if (user.role !== role) {
      return res.status(403).json({
        success: false,
        message: 'Incorrect role selected'
      })
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated'
      })
    }

    const token = generateToken(user._id, user.tokenVersion ?? 0)

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    })

  } catch (error) {
    console.error(error.message)

    res.status(500).json({
      success: false,
      message: 'Login failed'
    })
  }
}

// Get currently logged-in user
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  })
}

// Change password for authenticated user
export const changePassword = async (req, res) => {
  try {
    const errors = validationResult(req)

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg
      })
    }

    const { currentPassword, newPassword } = req.body

    const user = await User.findById(req.user._id).select('+password')

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive account'
      })
    }

    const isMatch = await user.comparePassword(currentPassword)
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      })
    }

    user.password = newPassword
    user.mustChangePassword = false
    user.tokenVersion = (user.tokenVersion ?? 0) + 1

    await user.save()

    const token = generateToken(user._id, user.tokenVersion)

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    })
  } catch (error) {
    console.error(error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to change password'
    })
  }
}