import mongoose from 'mongoose'

const ratingField = {
  type: Number,
  required: true,
  min: [1, 'Rating must be between 1 and 5'],
  max: [5, 'Rating must be between 1 and 5'],
  validate: {
    validator: Number.isInteger,
    message: 'Rating must be an integer between 1 and 5'
  }
}

const feedbackSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    ratings: {
      foodQuality: ratingField,
      taste: ratingField,
      cleanliness: ratingField,
      serviceSpeed: ratingField,
      overallExperience: ratingField
    },

    suggestions: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Suggestions cannot exceed 1000 characters']
    },

    isRead: {
      type: Boolean,
      default: false
    },

    readBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

feedbackSchema.index({ isRead: 1, createdAt: -1 })
feedbackSchema.index({ createdAt: -1 })
feedbackSchema.index({ 'ratings.overallExperience': 1 })
feedbackSchema.index({ studentId: 1, createdAt: -1 })

const Feedback = mongoose.model('Feedback', feedbackSchema)

export default Feedback
