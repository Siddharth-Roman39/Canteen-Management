import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '')

    if (!token) {
      return next(new Error('Authentication required'))
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id)

    if (!user || !user.isActive) {
      return next(new Error('Invalid or inactive account'))
    }

    const userTokenVersion = user.tokenVersion ?? 0
    const decodedTokenVersion = decoded.tokenVersion ?? 0
    if (decodedTokenVersion !== userTokenVersion) {
      return next(new Error('Session expired'))
    }

    if (user.mustChangePassword) {
      return next(new Error('Password change required'))
    }

    socket.user = user
    next()
  } catch {
    next(new Error('Invalid or expired token'))
  }
}
