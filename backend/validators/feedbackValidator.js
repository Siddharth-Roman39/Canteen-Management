import { body, param, query } from 'express-validator'

const ratingValidator = (field, label) =>
  body(`ratings.${field}`)
    .exists({ checkNull: true })
    .withMessage(`${label} rating is required`)
    .bail()
    .isInt({ min: 1, max: 5 })
    .withMessage(`${label} rating must be an integer between 1 and 5`)
    .toInt()

export const feedbackIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid feedback ID')
]

export const createFeedbackValidator = [
  ratingValidator('foodQuality', 'Food quality'),
  ratingValidator('taste', 'Taste'),
  ratingValidator('cleanliness', 'Cleanliness'),
  ratingValidator('serviceSpeed', 'Service speed'),
  ratingValidator('overallExperience', 'Overall experience'),
  body('suggestions')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Suggestions cannot exceed 1000 characters')
]

export const listFeedbackQueryValidator = [
  query('status')
    .optional()
    .isIn(['unread', 'read', 'all'])
    .withMessage('Invalid status filter'),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query is too long'),
  query('rating')
    .optional()
    .custom((val) => val === 'all' || ['1', '2', '3', '4', '5'].includes(String(val)))
    .withMessage('Invalid rating filter'),
  query('sort')
    .optional()
    .isIn(['newest', 'oldest'])
    .withMessage('Invalid sort option'),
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
