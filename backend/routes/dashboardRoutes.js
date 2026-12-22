import express from 'express'
import {
  getStudentDashboard,
  getStaffDashboard,
  getAdminDashboard
} from '../controllers/dashboardController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect)

router.get('/student', authorize('student'), getStudentDashboard)
router.get('/staff', authorize('staff'), getStaffDashboard)
router.get('/admin', authorize('admin'), getAdminDashboard)

export default router
