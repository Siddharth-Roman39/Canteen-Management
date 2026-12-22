import express from 'express'
import {
  getUsers,
  getUserStats,
  getUserById,
  createUser,
  updateUserStatus,
  resetStaffPassword
} from '../controllers/userController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import {
  userIdParamValidator,
  listUsersQueryValidator,
  createUserValidator,
  updateUserStatusValidator,
  resetPasswordValidator
} from '../validators/userValidator.js'

const router = express.Router()

router.use(protect, authorize('admin'))

router.get('/', listUsersQueryValidator, getUsers)
router.get('/stats', getUserStats)
router.get('/:id', userIdParamValidator, getUserById)
router.post('/', createUserValidator, createUser)
router.patch(
  '/:id/status',
  userIdParamValidator,
  updateUserStatusValidator,
  updateUserStatus
)
router.patch(
  '/:id/reset-password',
  userIdParamValidator,
  resetPasswordValidator,
  resetStaffPassword
)

export default router
