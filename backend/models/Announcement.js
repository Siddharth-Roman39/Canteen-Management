import mongoose from 'mongoose'

export const ANNOUNCEMENT_PRIORITIES = ['low', 'medium', 'high']

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters']
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },

    imageUrl: {
      type: String,
      default: '',
      trim: true
    },

    imagePublicId: {
      type: String,
      default: null,
      trim: true
    },

    priority: {
      type: String,
      enum: {
        values: ANNOUNCEMENT_PRIORITIES,
        message: 'Priority must be low, medium, or high'
      },
      default: 'medium'
    },

    isPublished: {
      type: Boolean,
      default: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    publishedAt: {
      type: Date,
      default: Date.now
    },

    expiresAt: {
      type: Date,
      default: null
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

announcementSchema.index({ isActive: 1, isPublished: 1, priority: 1, publishedAt: -1 })
announcementSchema.index({ isActive: 1, expiresAt: 1 })
announcementSchema.index({ createdAt: -1 })

const Announcement = mongoose.model('Announcement', announcementSchema)

export default Announcement
