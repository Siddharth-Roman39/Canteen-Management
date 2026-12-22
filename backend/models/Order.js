import mongoose from 'mongoose'

export const ORDER_STATUSES = [
  'pending_payment',
  'placed',
  'preparing',
  'prepared',
  'completed',
  'cancelled'
]

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    category: {
      type: String,
      required: true,
      trim: true
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },
    unitPricePaise: {
      type: Number,
      required: true,
      min: 0
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 20
    },
    itemTotal: {
      type: Number,
      required: true,
      min: 0
    },
    itemTotalPaise: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
)

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      default: null
    },
    newStatus: {
      type: String,
      required: true,
      enum: ORDER_STATUSES
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      default: '',
      trim: true
    }
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    tokenNumber: {
      type: Number,
      default: null
    },
    tokenDate: {
      type: String,
      default: null
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item'
      }
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },
    subtotalPaise: {
      type: Number,
      required: true,
      min: 0
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    totalAmountPaise: {
      type: Number,
      required: true,
      min: 0
    },
    instructions: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending_payment'
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null
    },
    idempotencyKey: {
      type: String,
      default: null
    },
    billNumber: {
      type: String,
      default: null
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    cancellationReason: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    placedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    },
    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

orderSchema.index({ studentId: 1, createdAt: -1 })
orderSchema.index({ status: 1, createdAt: 1 })
orderSchema.index({ tokenDate: 1, status: 1 })
orderSchema.index(
  { tokenDate: 1, tokenNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { tokenNumber: { $type: 'number' } }
  }
)
orderSchema.index(
  { studentId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: 'string' } }
  }
)

const Order = mongoose.model('Order', orderSchema)

export default Order
