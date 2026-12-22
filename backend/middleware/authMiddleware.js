import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const PASSWORD_CHANGE_ALLOWED_PATHS = [
  '/api/auth/me',
  '/api/auth/change-password'
]

// Verify JWT token
export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization

  if (
    !authorization ||
    !authorization.startsWith('Bearer ')
  ) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    })
  }

  try {
    const token = authorization.split(' ')[1]

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    )

    const user = await User.findById(decoded.id)

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or inactive account'
      })
    }

    const userTokenVersion = user.tokenVersion ?? 0
    const decodedTokenVersion = decoded.tokenVersion ?? 0

    if (decodedTokenVersion !== userTokenVersion) {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.'
      })
    }

    const requestPath = `${req.baseUrl}${req.path}`
    if (
      user.mustChangePassword &&
      !PASSWORD_CHANGE_ALLOWED_PATHS.includes(requestPath)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Password change required before accessing this resource',
        code: 'MUST_CHANGE_PASSWORD'
      })
    }

    req.user = user

    next()

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    })
  }
}

// Check user role
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    next()
  }
}
