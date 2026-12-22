import fs from 'fs/promises'
import path from 'path'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import MenuItem from '../models/MenuItem.js'
import Announcement from '../models/Announcement.js'
import { getCloudinaryClient } from '../config/cloudinary.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const UPLOADS_ROOT_DIR = path.resolve(__dirname, '..', 'uploads')
export const MENU_UPLOADS_DIR = path.join(UPLOADS_ROOT_DIR, 'menu')
export const ANNOUNCEMENT_UPLOADS_DIR = path.join(
  UPLOADS_ROOT_DIR,
  'announcements'
)

const FOLDER_CONFIG = {
  menu: {
    dir: MENU_UPLOADS_DIR,
    urlPrefix: '/uploads/menu/',
    cloudinaryFolder: 'canteen-management/menu',
    filePrefix: 'menu',
    model: MenuItem,
    transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto:good' }]
  },
  announcements: {
    dir: ANNOUNCEMENT_UPLOADS_DIR,
    urlPrefix: '/uploads/announcements/',
    cloudinaryFolder: 'canteen-management/announcements',
    filePrefix: 'announcement',
    model: Announcement,
    transformation: [{ width: 1600, height: 1200, crop: 'limit', quality: 'auto:good' }]
  }
}

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
}

export const ensureUploadDir = async (folder = 'menu') => {
  const config = FOLDER_CONFIG[folder]
  if (!config) throw new Error(`Unknown upload folder: ${folder}`)
  await fs.mkdir(config.dir, { recursive: true })
}

export const ensureAllUploadDirs = async () => {
  await Promise.all([
    ensureUploadDir('menu'),
    ensureUploadDir('announcements')
  ])
}

export const ensureMenuUploadDir = () => ensureUploadDir('menu')

export const detectImageTypeFromBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png'
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }

  return null
}

const validateImageFile = (file) => {
  if (!file || !file.buffer) {
    const error = new Error('No image file provided')
    error.statusCode = 400
    throw error
  }

  const detectedMime = detectImageTypeFromBuffer(file.buffer)
  if (!detectedMime || !ALLOWED_IMAGE_TYPES[detectedMime]) {
    const error = new Error(
      'Invalid image format. Only JPEG, PNG, and WebP images are allowed.'
    )
    error.statusCode = 400
    throw error
  }

  if (file.mimetype && !ALLOWED_IMAGE_TYPES[file.mimetype]) {
    const error = new Error(
      'Unsupported image format. Only JPEG, PNG, and WebP are allowed.'
    )
    error.statusCode = 400
    throw error
  }

  return detectedMime
}

const uploadBufferToCloudinary = (buffer, config) => {
  const cloudinary = getCloudinaryClient()
  const uniqueId = `${config.filePrefix}-${Date.now()}-${crypto.randomUUID()}`

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: config.cloudinaryFolder,
        public_id: uniqueId,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        overwrite: false,
        unique_filename: true,
        transformation: config.transformation
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', {
            name: error.name || 'Error',
            httpCode: error.http_code || null,
            message: error.message || 'Unknown upload error',
            folder: config.cloudinaryFolder
          })

          const isPermissionError = error.http_code === 403
          const wrapped = new Error(
            isPermissionError
              ? 'Cloudinary upload forbidden (403): API key is missing upload (create) permission.'
              : 'Unable to upload image. Please try again.'
          )
          wrapped.statusCode = isPermissionError ? 403 : 502
          return reject(wrapped)
        }
        resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format
        })
      }
    )

    stream.end(buffer)
  })
}

export const uploadImage = async (file, folder = 'menu') => {
  const config = FOLDER_CONFIG[folder]
  if (!config) {
    throw new Error(`Unknown upload folder: ${folder}`)
  }

  validateImageFile(file)
  return uploadBufferToCloudinary(file.buffer, config)
}

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || typeof publicId !== 'string') return

  try {
    const cloudinary = getCloudinaryClient()
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' })
  } catch (error) {
    console.error('Failed to remove Cloudinary image:', error.message)
  }
}

export const deleteImageIfUnused = async (
  { imageUrl = '', imagePublicId = '' } = {},
  folder = 'menu',
  excludeId = null
) => {
  const config = FOLDER_CONFIG[folder]
  if (!config) return

  // Delete Cloudinary asset if public ID exists and no other record references it
  if (imagePublicId && typeof imagePublicId === 'string') {
    const query = { imagePublicId }
    if (excludeId) {
      query._id = { $ne: excludeId }
    }
    const stillReferenced = await config.model.exists(query)
    if (!stillReferenced) {
      await deleteCloudinaryImage(imagePublicId)
    }
    return
  }

  // Backward-compatible cleanup for legacy local files
  if (!imageUrl || typeof imageUrl !== 'string') return
  if (!imageUrl.startsWith(config.urlPrefix)) return

  const safeFileName = path.basename(imageUrl)
  if (!safeFileName || safeFileName === '.' || safeFileName === '..') return

  const query = { imageUrl }
  if (excludeId) {
    query._id = { $ne: excludeId }
  }

  const stillReferenced = await config.model.exists(query)
  if (stillReferenced) return

  const fullPath = path.resolve(config.dir, safeFileName)
  if (!fullPath.startsWith(config.dir + path.sep)) return

  try {
    await fs.unlink(fullPath)
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Failed to remove unused local image:', error.message)
    }
  }
}

export const uploadMenuImageAsset = (file) => uploadImage(file, 'menu')
export const deleteMenuImageIfUnused = (asset, excludeItemId = null) =>
  deleteImageIfUnused(
    typeof asset === 'string' ? { imageUrl: asset } : asset,
    'menu',
    excludeItemId
  )

export const uploadAnnouncementImageAsset = (file) =>
  uploadImage(file, 'announcements')
export const deleteAnnouncementImageIfUnused = (
  asset,
  excludeAnnouncementId = null
) =>
  deleteImageIfUnused(
    typeof asset === 'string' ? { imageUrl: asset } : asset,
    'announcements',
    excludeAnnouncementId
  )

export const uploadLocalFileToCloudinary = async (absoluteFilePath, folder = 'menu') => {
  const config = FOLDER_CONFIG[folder]
  if (!config) throw new Error(`Unknown upload folder: ${folder}`)

  const buffer = await fs.readFile(absoluteFilePath)
  const detectedMime = detectImageTypeFromBuffer(buffer)
  if (!detectedMime || !ALLOWED_IMAGE_TYPES[detectedMime]) {
    throw new Error('Skipped non-JPEG/PNG/WebP local file')
  }

  return uploadBufferToCloudinary(buffer, config)
}
