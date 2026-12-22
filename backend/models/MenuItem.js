import mongoose from 'mongoose'

export const MENU_CATEGORIES = [
  'Snacks',
  'Main Course',
  'Beverages',
  'Desserts'
]

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [100, 'Item name cannot exceed 100 characters']
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [500, 'Description cannot exceed 500 characters']
    },

    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0.01, 'Price must be greater than 0'],
      max: [100000, 'Price is too high'],
      validate: {
        validator: (value) => {
          return Number.isFinite(value) && Math.round(value * 100) === value * 100
        },
        message: 'Price can have at most two decimal places'
      }
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: MENU_CATEGORIES,
        message: 'Invalid food category'
      }
    },

    imageUrl: {
      type: String,
      required: [true, 'Image is required'],
      trim: true
    },

    imagePublicId: {
      type: String,
      default: null,
      trim: true
    },

    isAvailable: {
      type: Boolean,
      default: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
)

menuItemSchema.index({ isActive: 1, category: 1, isAvailable: 1 })
menuItemSchema.index({ isActive: 1, createdAt: -1 })
menuItemSchema.index({ isActive: 1, price: 1 })
menuItemSchema.index({ isActive: 1, name: 1 })

const MenuItem = mongoose.model('MenuItem', menuItemSchema)

export default MenuItem
