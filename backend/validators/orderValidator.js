import { body, param, query } from 'express-validator'

export const orderIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid order ID')
]

export const validateCartValidator = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Cart must contain at least one item'),
  body('items.*.menuItemId')
    .isMongoId()
    .withMessage('Invalid menu item ID in cart'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 20 })
    .withMessage('Quantity must be an integer between 1 and 20')
]

export const createOrderValidator = [
  ...validateCartValidator,
  body('instructions')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Special instructions cannot exceed 500 characters'),
  body('idempotencyKey')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 8, max: 120 })
    .withMessage('Invalid idempotency key')
]

export const listOrdersQueryValidator = [
  query('status')
    .optional()
    .isString()
    .trim()
    .isIn([
      'all',
      'active',
      'placed',
      'preparing',
      'prepared',
      'completed',
      'cancelled'
    ])
    .withMessage('Invalid status filter'),
  query('paymentStatus')
    .optional()
    .isString()
    .trim()
    .isIn(['all', 'pending', 'successful', 'failed'])
    .withMessage('Invalid payment status filter'),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query is too long'),
  query('date')
    .optional()
    .isString()
    .trim()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Invalid date format (YYYY-MM-DD)'),
  query('startDate')
    .optional()
    .isString()
    .trim()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Invalid startDate format (YYYY-MM-DD)'),
  query('endDate')
    .optional()
    .isString()
    .trim()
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

export const updateOrderStatusValidator = [
  body('status')
    .isString()
    .trim()
    .isIn(['preparing', 'prepared', 'completed'])
    .withMessage('Invalid target order status'),
  body('reason')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Reason cannot exceed 300 characters')
]

export const cancelOrderValidator = [
  body('reason')
    .isString()
    .withMessage('Cancellation reason is required')
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('Cancellation reason must be between 3 and 500 characters')
]
