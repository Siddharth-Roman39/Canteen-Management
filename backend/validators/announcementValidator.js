import { body, param, query } from 'express-validator'
import { ANNOUNCEMENT_PRIORITIES } from '../models/Announcement.js'

export const announcementIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid announcement ID')
]

export const listAnnouncementsQueryValidator = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query is too long'),
  query('priority')
    .optional()
    .isIn(['all', ...ANNOUNCEMENT_PRIORITIES])
    .withMessage('Invalid priority filter'),
  query('status')
    .optional()
    .isIn(['all', 'published', 'unpublished'])
    .withMessage('Invalid status filter'),
  query('startDate')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Invalid startDate format (YYYY-MM-DD)'),
  query('endDate')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Invalid endDate format (YYYY-MM-DD)'),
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

export const createOrUpdateAnnouncementValidator = [
  body('title')
    .isString()
    .withMessage('Title is required')
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('Title must be between 3 and 120 characters'),
  body('description')
    .isString()
    .withMessage('Description is required')
    .trim()
    .isLength({ min: 5, max: 2000 })
    .withMessage('Description must be between 5 and 2000 characters'),
  body('priority')
    .isString()
    .trim()
    .isIn(ANNOUNCEMENT_PRIORITIES)
    .withMessage('Priority must be low, medium, or high'),
  body('isPublished')
    .optional()
    .custom((val) => {
      if (typeof val === 'boolean') return true
      if (typeof val === 'string' && ['true', 'false'].includes(val.toLowerCase())) {
        return true
      }
      return false
    })
    .withMessage('isPublished must be true or false'),
  body('expiresAt')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Invalid expiry date')
]

export const publishAnnouncementValidator = [
  body('isPublished')
    .exists({ checkNull: true })
    .withMessage('isPublished is required')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('isPublished must be a boolean')
]
