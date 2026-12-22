import express from 'express'
import {
  getAnnouncements,
  getAnnouncementStatistics,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementPublish,
  deleteAnnouncement
} from '../controllers/announcementController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { uploadAnnouncementImage } from '../middleware/uploadMiddleware.js'
import {
  announcementIdParamValidator,
  listAnnouncementsQueryValidator,
  createOrUpdateAnnouncementValidator,
  publishAnnouncementValidator
} from '../validators/announcementValidator.js'

const router = express.Router()

router.use(protect)

router.get(
  '/',
  authorize('student', 'staff', 'admin'),
  listAnnouncementsQueryValidator,
  getAnnouncements
)

router.get(
  '/stats',
  authorize('admin'),
  getAnnouncementStatistics
)

router.get(
  '/:id',
  authorize('student', 'staff', 'admin'),
  announcementIdParamValidator,
  getAnnouncementById
)

router.post(
  '/',
  authorize('staff', 'admin'),
  uploadAnnouncementImage,
  createOrUpdateAnnouncementValidator,
  createAnnouncement
)

router.put(
  '/:id',
  authorize('admin'),
  announcementIdParamValidator,
  uploadAnnouncementImage,
  createOrUpdateAnnouncementValidator,
  updateAnnouncement
)

router.patch(
  '/:id/publish',
  authorize('admin'),
  announcementIdParamValidator,
  publishAnnouncementValidator,
  toggleAnnouncementPublish
)

router.delete(
  '/:id',
  authorize('admin'),
  announcementIdParamValidator,
  deleteAnnouncement
)

export default router
