import dotenv from 'dotenv'
import Razorpay from 'razorpay'

dotenv.config()

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
})

const testConnection = async () => {
  try {
    await razorpay.orders.all({ count: 1 })

    console.log('Razorpay connected successfully!')
    console.log('API credentials are valid.')

  } catch (error) {
    console.error(
      'Razorpay connection failed:',
      error.error?.description || error.message
    )

    process.exitCode = 1
  }
}

testConnection()