import mongoose from 'mongoose'

export const WEBHOOK_PROCESSING_STATUSES = [
  'received',
  'processing',
  'processed',
  'ignored',
  'failed'
]

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    eventType: {
      type: String,
      required: true,
      trim: true
    },
    provider: {
      type: String,
      enum: ['razorpay'],
      default: 'razorpay'
    },
    status: {
      type: String,
      enum: WEBHOOK_PROCESSING_STATUSES,
      default: 'received'
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null
    },
    attempts: {
      type: Number,
      default: 0
    },
    lastError: {
      type: String,
      default: null,
      trim: true,
      maxlength: 500
    },
    receivedAt: {
      type: Date,
      default: Date.now
    },
    processedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

webhookEventSchema.index({ status: 1, receivedAt: 1 })
webhookEventSchema.index({ eventType: 1, createdAt: -1 })

const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema)

export default WebhookEvent
