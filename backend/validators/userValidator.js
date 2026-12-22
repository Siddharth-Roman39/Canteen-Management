import { body, param, query } from 'express-validator'

export const userIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid user ID')
]

export const listUsersQueryValidator = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query is too long'),

  query('role')
    .optional()
    .isString()
    .trim()
    .isIn(['all', 'student', 'staff', 'admin'])
    .withMessage('Invalid role filter'),

  query('status')
    .optional()
    .isString()
    .trim()
    .isIn(['all', 'active', 'inactive'])
    .withMessage('Invalid status filter'),

  query('sort')
    .optional()
    .isString()
    .trim()
    .isIn(['newest', 'oldest', 'name_asc', 'name_desc'])
    .withMessage('Invalid sort option'),

  query('page')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .toInt()
]

export const createUserValidator = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),

  body('email')
    .isEmail()
    .withMessage('Enter a valid email address')
    .bail()
    .trim()
    .toLowerCase(),

  body('role')
    .isString()
    .trim()
    .isIn(['staff', 'admin'])
    .withMessage('Role must be either staff or admin'),

  body('password')
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage('Temporary password must have at least 8 characters')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password is too long'),

  body('confirmPassword')
    .isString()
    .notEmpty()
    .withMessage('Please confirm the temporary password')
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match')
]

export const updateUserStatusValidator = [
  body('isActive')
    .exists({ checkNull: true })
    .withMessage('isActive is required')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean')
]

export const resetPasswordValidator = [
  body('password')
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage('Temporary password must have at least 8 characters')
    .bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password is too long'),

  body('confirmPassword')
    .isString()
    .notEmpty()
    .withMessage('Please confirm the temporary password')
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match')
]
