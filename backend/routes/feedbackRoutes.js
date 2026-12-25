import express from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  submitFeedback,
  getFeedbackList,
  getFeedbackStatistics,
  markFeedbackAsRead
} from '../controllers/feedbackController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import {
  feedbackIdParamValidator,
  createFeedbackValidator,
  listFeedbackQueryValidator
} from '../validators/feedbackValidator.js'

const router = express.Router()

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: 'Too many feedback submissions. Please try again later.'
  }
})

router.use(protect)

router.post(
  '/',
  authorize('student'),
  feedbackLimiter,
  createFeedbackValidator,
  submitFeedback
)

router.get(
  '/stats',
  authorize('staff', 'admin'),
  getFeedbackStatistics
)

router.get(
  '/',
  authorize('staff', 'admin'),
  listFeedbackQueryValidator,
  getFeedbackList
)

router.patch(
  '/:id/read',
  authorize('staff', 'admin'),
  feedbackIdParamValidator,
  markFeedbackAsRead
)

export default router
