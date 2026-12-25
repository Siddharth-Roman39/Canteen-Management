import express from 'express'
import { body } from 'express-validator'
import { rateLimit } from 'express-rate-limit'

import {
  register,
  login,
  getMe,
  changePassword
} from '../controllers/authController.js'

import {
  protect
} from '../middleware/authMiddleware.js'

const router = express.Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: {
    success: false,
    message: 'Too many attempts. Try again later.'
  }
})

// Student Registration
router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .isString()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Enter a valid name'),

    body('email')
      .isEmail()
      .withMessage('Enter a valid email')
      .bail()
      .trim()
      .toLowerCase(),

    body('password')
      .isString()
      .bail()
      .isLength({ min: 8 })
      .withMessage('Password must have at least 8 characters')
      .bail()
      .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
      .withMessage('Password is too long')
  ],
  register
)

// Common Login
router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .isEmail()
      .withMessage('Enter a valid email')
      .bail()
      .trim()
      .toLowerCase(),

    body('password')
      .isString()
      .notEmpty()
      .withMessage('Password is required')
      .bail()
      .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
      .withMessage('Password is too long'),

    body('role')
      .isIn(['student', 'staff', 'admin'])
      .withMessage('Select a valid role')
  ],
  login
)

// Current User
router.get('/me', protect, getMe)

// Change Password
router.patch(
  '/change-password',
  protect,
  [
    body('currentPassword')
      .isString()
      .notEmpty()
      .withMessage('Current password is required')
      .bail()
      .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
      .withMessage('Password is too long'),

    body('newPassword')
      .isString()
      .bail()
      .isLength({ min: 8 })
      .withMessage('New password must have at least 8 characters')
      .bail()
      .custom(value => Buffer.byteLength(value, 'utf8') <= 72)
      .withMessage('New password is too long'),

    body('confirmPassword')
      .isString()
      .notEmpty()
      .withMessage('Please confirm your new password')
      .bail()
      .custom((value, { req }) => value === req.body.newPassword)
      .withMessage('Passwords do not match')
  ],
  changePassword
)

export default router