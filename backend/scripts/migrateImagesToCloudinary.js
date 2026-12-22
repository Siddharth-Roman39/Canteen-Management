import dotenv from 'dotenv'
import mongoose from 'mongoose'
import path from 'path'
import fs from 'fs/promises'

import connectDB from '../config/db.js'
import MenuItem from '../models/MenuItem.js'
import Announcement from '../models/Announcement.js'
import {
  MENU_UPLOADS_DIR,
  ANNOUNCEMENT_UPLOADS_DIR,
  uploadLocalFileToCloudinary
} from '../services/imageStorageService.js'

dotenv.config()

const isDryRun = process.argv.includes('--dry-run')

const isLocalUploadUrl = (url, prefix) =>
  typeof url === 'string' && url.startsWith(prefix)

const migrateCollection = async ({
  label,
  model,
  folder,
  urlPrefix,
  baseDir
}) => {
  const docs = await model.find({
    imageUrl: { $regex: `^${urlPrefix}` },
    $or: [{ imagePublicId: null }, { imagePublicId: '' }, { imagePublicId: { $exists: false } }]
  })

  console.log(`[${label}] Found ${docs.length} local image record(s).`)

  let migrated = 0
  let skipped = 0
  let failed = 0

  for (const doc of docs) {
    if (!isLocalUploadUrl(doc.imageUrl, urlPrefix)) {
      skipped += 1
      continue
    }

    const relativeSubPath = doc.imageUrl.slice(urlPrefix.length)
    const fullPath = path.resolve(baseDir, relativeSubPath)

    if (!fullPath.startsWith(baseDir + path.sep)) {
      console.warn(`[${label}] Skipped unsafe path for ${doc._id}: ${doc.imageUrl}`)
      skipped += 1
      continue
    }

    try {
      await fs.access(fullPath)
    } catch {
      console.warn(`[${label}] Local file missing for ${doc._id}: ${doc.imageUrl}`)
      skipped += 1
      continue
    }

    if (isDryRun) {
      console.log(`[${label}] [DRY-RUN] Would upload ${doc._id}: ${doc.imageUrl}`)
      skipped += 1
      continue
    }

    try {
      const uploaded = await uploadLocalFileToCloudinary(fullPath, folder)
      doc.imageUrl = uploaded.imageUrl
      doc.imagePublicId = uploaded.imagePublicId
      await doc.save()
      migrated += 1
      console.log(`[${label}] Migrated ${doc._id} -> ${uploaded.imagePublicId}`)
    } catch (error) {
      failed += 1
      console.error(`[${label}] Failed ${doc._id}: ${error.message}`)
    }
  }

  console.log(
    `[${label}] Summary — Migrated: ${migrated}, Skipped: ${skipped}, Failed: ${failed}`
  )
}

const run = async () => {
  try {
    console.log(
      isDryRun
        ? 'Starting Cloudinary migration in DRY-RUN mode (no changes will be made)...'
        : 'Starting Cloudinary migration...'
    )
    await connectDB()

    await migrateCollection({
      label: 'MenuItem',
      model: MenuItem,
      folder: 'menu',
      urlPrefix: '/uploads/menu/',
      baseDir: MENU_UPLOADS_DIR
    })

    await migrateCollection({
      label: 'Announcement',
      model: Announcement,
      folder: 'announcements',
      urlPrefix: '/uploads/announcements/',
      baseDir: ANNOUNCEMENT_UPLOADS_DIR
    })

    console.log('Migration finished. Original local files were preserved.')
  } catch (error) {
    console.error('Migration failed:', error.message)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

run()
