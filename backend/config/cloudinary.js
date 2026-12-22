import { v2 as cloudinary } from 'cloudinary'

let isConfigured = false

export const getCloudinaryConfig = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error(
      'Cloudinary credentials are not configured on the server'
    )
    error.statusCode = 500
    throw error
  }

  return { cloudName, apiKey, apiSecret }
}

export const getCloudinaryClient = () => {
  if (!isConfigured) {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig()
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true
    })
    isConfigured = true
  }

  return cloudinary
}
