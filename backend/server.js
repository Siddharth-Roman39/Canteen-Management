import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors'
import mongoose from 'mongoose'
import connectDB from './config/db.js'

// Load environment variables
dotenv.config()

// Initialize Express
const app = express()

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL
}))

app.use(express.json())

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

// Server port
const PORT = process.env.PORT || 5000

// Connect database and start server
const startServer = async () => {
  try {
    await connectDB()

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  } catch (error) {
    console.error('Startup failed:', error.message)
    process.exit(1)
  }
}

startServer()