import express from 'express'
import http from 'http'
import dotenv from 'dotenv'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import mongoose from 'mongoose'
import path from 'path'
import { fileURLToPath } from 'url'

import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import menuRoutes from './routes/menuRoutes.js'
import userRoutes from './routes/userRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import invoiceRoutes from './routes/invoiceRoutes.js'
import feedbackRoutes from './routes/feedbackRoutes.js'
import announcementRoutes from './routes/announcementRoutes.js'
import analyticsRoutes from './routes/analyticsRoutes.js'
import { handleRazorpayWebhook } from './controllers/webhookController.js'
import { ensureAllUploadDirs } from './services/imageStorageService.js'
import { initSocketServer } from './sockets/socketServer.js'

// Load environment variables
dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Initialize Express & HTTP Server
const app = express()
const httpServer = http.createServer(app)

// Trust first proxy (required for Render / reverse proxy rate limiting & IP detection)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1)
}

// Security headers & response compression
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
)
app.use(compression())

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins
  })
)

// Razorpay webhook MUST receive the unparsed raw request body BEFORE express.json()
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json', limit: '1mb' }),
  handleRazorpayWebhook
)

// Standard JSON body parsing with explicit size limit
app.use(express.json({ limit: '1mb' }))

// Serve uploaded files statically (legacy local images & placeholders)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/menu', menuRoutes)
app.use('/api/users', userRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/invoices', invoiceRoutes)
app.use('/api/feedback', feedbackRoutes)
app.use('/api/announcements', announcementRoutes)
app.use('/api/analytics', analyticsRoutes)

// Root API
app.get('/', (req, res) => {
  res.json({
    message: 'Canteen Management API is running'
  })
})

// Health check API
app.get('/api/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1

  res.status(connected ? 200 : 503).json({
    success: connected,
    message: 'Canteen Management API',
    database: connected ? 'Connected' : 'Disconnected'
  })
})

// API 404 handler
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  })
})

// Centralized error handler
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload'
    })
  }

  console.error('Unhandled error:', err.message)

  const statusCode = err.statusCode || err.status || 500
  const message =
    statusCode < 500 || process.env.NODE_ENV !== 'production'
      ? err.message || 'Internal server error'
      : 'Internal server error'

  res.status(statusCode).json({
    success: false,
    message
  })
})

// Initialize Socket.IO
initSocketServer(httpServer)

// Server port
const PORT = process.env.PORT || 5000

// Connect database and start server
const startServer = async () => {
  try {
    await ensureAllUploadDirs()
    await connectDB()

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Startup failed:', error.message)
    process.exit(1)
  }
}

startServer()
