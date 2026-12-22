import { body, param, query } from 'express-validator'
import { MENU_CATEGORIES } from '../models/MenuItem.js'

const VALID_SORT_OPTIONS = [
  'newest',
  'oldest',
  'name_asc',
  'name_desc',
  'price_asc',
  'price_desc'
]

export const menuIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid menu item ID')
]

export const listMenuQueryValidator = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query is too long'),

  query('category')
    .optional()
    .isString()
    .trim()
    .custom((val) => val === 'all' || MENU_CATEGORIES.includes(val))
    .withMessage('Invalid category filter'),

  query('availability')
    .optional()
    .isString()
    .trim()
    .isIn(['all', 'available', 'unavailable', 'true', 'false'])
    .withMessage('Invalid availability filter'),

  query('sort')
    .optional()
    .isString()
    .trim()
    .isIn(VALID_SORT_OPTIONS)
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

export const createOrUpdateMenuValidator = [
  body('name')
    .isString()
    .withMessage('Item name is required')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Item name must be between 2 and 100 characters'),

  body('description')
    .isString()
    .withMessage('Description is required')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Description must be between 5 and 500 characters'),

  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .bail()
    .custom((val) => {
      const num = Number(val)
      if (!Number.isFinite(num) || num <= 0 || num > 100000) {
        return false
      }
      return /^\d+(\.\d{1,2})?$/.test(String(val).trim())
    })
    .withMessage('Price must be a positive number with up to 2 decimal places'),

  body('category')
    .isString()
    .trim()
    .isIn(MENU_CATEGORIES)
    .withMessage('Select a valid category'),

  body('isAvailable')
    .optional()
    .custom((val) => {
      if (typeof val === 'boolean') return true
      if (typeof val === 'string' && ['true', 'false'].includes(val.toLowerCase())) {
        return true
      }
      return false
    })
    .withMessage('Availability must be true or false')
]

export const availabilityValidator = [
  body('isAvailable')
    .exists({ checkNull: true })
    .withMessage('isAvailable is required')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('isAvailable must be a boolean')
]
