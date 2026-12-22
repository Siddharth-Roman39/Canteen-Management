import Feedback from '../models/Feedback.js'

const roundOne = (val) => {
  if (val === null || val === undefined || !Number.isFinite(val)) return 0
  return Math.round(val * 10) / 10
}

export const getFeedbackStats = async ({ matchFilter = {} } = {}) => {
  const [summaryAgg, unreadCount, distributionAgg] = await Promise.all([
    Feedback.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          avgFoodQuality: { $avg: '$ratings.foodQuality' },
          avgTaste: { $avg: '$ratings.taste' },
          avgCleanliness: { $avg: '$ratings.cleanliness' },
          avgServiceSpeed: { $avg: '$ratings.serviceSpeed' },
          avgOverallExperience: { $avg: '$ratings.overallExperience' }
        }
      }
    ]),
    Feedback.countDocuments({ ...matchFilter, isRead: false }),
    Feedback.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$ratings.overallExperience',
          count: { $sum: 1 }
        }
      }
    ])
  ])

  const summary = summaryAgg[0] || {
    totalSubmissions: 0,
    avgFoodQuality: 0,
    avgTaste: 0,
    avgCleanliness: 0,
    avgServiceSpeed: 0,
    avgOverallExperience: 0
  }

  const distribution = [1, 2, 3, 4, 5].map((star) => {
    const found = distributionAgg.find((d) => d._id === star)
    return {
      rating: star,
      label: `${star} Star${star > 1 ? 's' : ''}`,
      count: found ? found.count : 0
    }
  })

  return {
    totalSubmissions: summary.totalSubmissions,
    unreadCount,
    averages: {
      foodQuality: roundOne(summary.avgFoodQuality),
      taste: roundOne(summary.avgTaste),
      cleanliness: roundOne(summary.avgCleanliness),
      serviceSpeed: roundOne(summary.avgServiceSpeed),
      overallExperience: roundOne(summary.avgOverallExperience)
    },
    distribution
  }
}
