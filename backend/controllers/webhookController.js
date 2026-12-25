import { verifyWebhookSignature } from '../services/payments/razorpayPaymentProvider.js'
import { processRazorpayWebhookEvent } from '../services/webhookService.js'

// POST /api/payments/webhook (Raw body required for HMAC verification)
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature']
    const eventId = req.headers['x-razorpay-event-id']
    const rawBody = req.body

    if (!signature || !rawBody || !Buffer.isBuffer(rawBody)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook request'
      })
    }

    let isValid = false
    try {
      isValid = verifyWebhookSignature({ rawBody, signature })
    } catch (configError) {
      console.error('Webhook configuration error:', configError.message)
      return res.status(500).json({
        success: false,
        message: 'Webhook verification unavailable'
      })
    }

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook signature'
      })
    }

    let parsedBody
    try {
      parsedBody = JSON.parse(rawBody.toString('utf8'))
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Malformed webhook payload'
      })
    }

    const eventType = parsedBody?.event
    if (!eventId || !eventType) {
      return res.status(400).json({
        success: false,
        message: 'Missing event metadata'
      })
    }

    const result = await processRazorpayWebhookEvent({
      eventId: String(eventId),
      eventType: String(eventType),
      payload: parsedBody?.payload || {}
    })

    return res.status(200).json({
      success: true,
      message: 'Webhook processed',
      status: result.status
    })
  } catch (error) {
    console.error('Webhook processing error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Webhook processing failed'
    })
  }
}
