import Razorpay from 'razorpay'

let razorpayInstance = null

export const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim()
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
  const currency = (process.env.RAZORPAY_CURRENCY || 'INR').trim().toUpperCase()

  if (!keyId || !keySecret) {
    const error = new Error(
      'Razorpay credentials are not configured on the server'
    )
    error.statusCode = 500
    throw error
  }

  if (!keyId.startsWith('rzp_test_')) {
    const error = new Error(
      'Only Razorpay Test Mode credentials (rzp_test_*) are allowed in this phase'
    )
    error.statusCode = 403
    throw error
  }

  if (currency !== 'INR') {
    const error = new Error('Only INR currency is supported')
    error.statusCode = 400
    throw error
  }

  return {
    keyId,
    keySecret,
    currency,
    environment: 'test'
  }
}

export const getRazorpayClient = () => {
  if (razorpayInstance) {
    return razorpayInstance
  }

  const { keyId, keySecret } = getRazorpayConfig()
  razorpayInstance = new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  })

  return razorpayInstance
}
