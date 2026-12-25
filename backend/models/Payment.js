import mongoose from 'mongoose'

export const PAYMENT_STATUSES = ['pending', 'successful', 'failed']
export const PAYMENT_ENVIRONMENTS = ['mock', 'test', 'live']
export const CAPTURE_STATUSES = [
  'not_applicable',
  'authorized',
  'captured',
  'failed'
]
export const REFUND_STATUSES = [
  'not_requested',
  'not_required',
  'pending',
  'processing',
  'processed',
  'refunded',
  'failed'
]

const excessPaymentSchema = new mongoose.Schema(
  {
    providerPaymentId: { type: String, required: true, trim: true },
    amountPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    capturedAt: { type: Date, default: Date.now },
    reconciled: { type: Boolean, default: false }
  },
  { _id: false }
)

const paymentSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    provider: {
      type: String,
      enum: ['mock', 'razorpay'],
      required: true
    },
    environment: {
      type: String,
      enum: PAYMENT_ENVIRONMENTS,
      default: 'mock'
    },
    receipt: {
      type: String,
      default: null,
      trim: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    providerOrderId: {
      type: String,
      required: true,
      trim: true
    },
    providerPaymentId: {
      type: String,
      default: null,
      trim: true
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending'
    },
    captureStatus: {
      type: String,
      enum: CAPTURE_STATUSES,
      default: 'not_applicable'
    },
    needsReconciliation: {
      type: Boolean,
      default: false
    },
    excessPayments: {
      type: [excessPaymentSchema],
      default: []
    },
    failureReason: {
      type: String,
      default: null,
      trim: true
    },
    refundStatus: {
      type: String,
      enum: REFUND_STATUSES,
      default: 'not_required'
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    refundAmountPaise: {
      type: Number,
      default: 0,
      min: 0
    },
    refundReference: {
      type: String,
      default: null,
      trim: true
    },
    refundReason: {
      type: String,
      default: null,
      trim: true
    },
    refundIdempotencyKey: {
      type: String,
      default: null,
      trim: true
    },
    refundError: {
      type: String,
      default: null,
      trim: true
    },
    refundRequestedAt: {
      type: Date,
      default: null
    },
    paidAt: {
      type: Date,
      default: null
    },
    refundedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

paymentSchema.index({ orderId: 1, status: 1 })
paymentSchema.index({ studentId: 1, createdAt: -1 })
paymentSchema.index({ provider: 1, environment: 1, status: 1, paidAt: -1 })
paymentSchema.index(
  { providerOrderId: 1 },
  { unique: true }
)
paymentSchema.index(
  { providerPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerPaymentId: { $type: 'string' } }
  }
)
paymentSchema.index(
  { refundReference: 1 },
  {
    unique: true,
    partialFilterExpression: { refundReference: { $type: 'string' } }
  }
)
paymentSchema.index(
  { orderId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'successful' }
  }
)

const Payment = mongoose.model('Payment', paymentSchema)

export default Payment
