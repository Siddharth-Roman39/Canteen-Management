import multer from 'multer'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const error = new Error('Only JPEG, PNG, and WebP images are allowed')
    error.statusCode = 400
    return cb(error, false)
  }
  cb(null, true)
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES
  },
  fileFilter
})

export const uploadSingleImage = (fieldName = 'image') => {
  return (req, res, next) => {
    const singleUpload = upload.single(fieldName)

    singleUpload(req, res, (err) => {
      if (!err) {
        return next()
      }

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            success: false,
            message: 'Image size must not exceed 5 MB'
          })
        }

        return res.status(400).json({
          success: false,
          message: err.message || 'File upload error'
        })
      }

      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || 'Invalid image upload'
      })
    })
  }
}

export const uploadMenuImage = uploadSingleImage('image')
export const uploadAnnouncementImage = uploadSingleImage('image')
