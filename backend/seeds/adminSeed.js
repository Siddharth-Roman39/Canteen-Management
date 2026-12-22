import dotenv from 'dotenv'
import mongoose from 'mongoose'

import connectDB from '../config/db.js'
import User from '../models/User.js'

dotenv.config()

const seedAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } =
      process.env

    if (
      !ADMIN_NAME ||
      !ADMIN_EMAIL ||
      !ADMIN_PASSWORD ||
      ADMIN_PASSWORD.length < 8 ||
      Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72
    ) {
      throw new Error('Invalid admin configuration')
    }

    await connectDB()

    const existingAdmin = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase().trim()
    })

    if (existingAdmin) {
      if (existingAdmin.role !== 'admin') {
        throw new Error('Email belongs to a non-admin account')
      }

      console.log('Admin already exists')
      return
    }

    const admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin'
    })

    console.log('Admin created successfully')
    console.log(`Email: ${admin.email}`)
    console.log(`Role: ${admin.role}`)

  } catch (error) {
    console.error('Seeding failed:', error.message)
    process.exitCode = 1

  } finally {
    await mongoose.disconnect()
  }
}

seedAdmin()