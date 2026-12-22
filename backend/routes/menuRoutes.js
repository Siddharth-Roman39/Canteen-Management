import express from 'express'
import {
  getMenuItems,
  getMenuStats,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  updateMenuItemAvailability
} from '../controllers/menuController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { uploadMenuImage } from '../middleware/uploadMiddleware.js'
import {
  menuIdParamValidator,
  listMenuQueryValidator,
  createOrUpdateMenuValidator,
  availabilityValidator
} from '../validators/menuValidator.js'

const router = express.Router()

router.use(protect)

router.get(
  '/',
  authorize('student', 'staff', 'admin'),
  listMenuQueryValidator,
  getMenuItems
)

router.get(
  '/stats',
  authorize('staff', 'admin'),
  getMenuStats
)

router.get(
  '/:id',
  authorize('student', 'staff', 'admin'),
  menuIdParamValidator,
  getMenuItemById
)

router.post(
  '/',
  authorize('admin'),
  uploadMenuImage,
  createOrUpdateMenuValidator,
  createMenuItem
)

router.put(
  '/:id',
  authorize('admin'),
  menuIdParamValidator,
  uploadMenuImage,
  createOrUpdateMenuValidator,
  updateMenuItem
)

router.delete(
  '/:id',
  authorize('admin'),
  menuIdParamValidator,
  deleteMenuItem
)

router.patch(
  '/:id/availability',
  authorize('staff', 'admin'),
  menuIdParamValidator,
  availabilityValidator,
  updateMenuItemAvailability
)

export default router
