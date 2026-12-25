import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Feedback from '../models/Feedback.js'
import User from '../models/User.js'
import { getFeedbackStats } from './feedbackService.js'

const KOLKATA_TZ = 'Asia/Kolkata'
const MAX_RANGE_DAYS = 366

const toKolkataDateStr = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date)

const shiftDateStr = (dateStr, deltaDays) => {
  const d = new Date(`${dateStr}T00:00:00+05:30`)
  d.setDate(d.getDate() + deltaDays)
  return toKolkataDateStr(d)
}

export const resolveDateRange = ({
  period = 'last_7_days',
  startDate = '',
  endDate = ''
} = {}) => {
  const todayStr = toKolkataDateStr(new Date())
  let startStr = todayStr
  let endStr = todayStr

  if (period === 'custom' && startDate && endDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      const error = new Error('Invalid date format. Use YYYY-MM-DD.')
      error.statusCode = 400
      throw error
    }
    startStr = startDate
    endStr = endDate
  } else if (period === 'today') {
    startStr = todayStr
    endStr = todayStr
  } else if (period === 'yesterday') {
    const y = shiftDateStr(todayStr, -1)
    startStr = y
    endStr = y
  } else if (period === 'last_7_days') {
    startStr = shiftDateStr(todayStr, -6)
    endStr = todayStr
  } else if (period === 'last_30_days') {
    startStr = shiftDateStr(todayStr, -29)
    endStr = todayStr
  } else if (period === 'this_month') {
    startStr = `${todayStr.slice(0, 7)}-01`
    endStr = todayStr
  } else if (period === 'last_month') {
    const firstOfThisMonth = new Date(`${todayStr.slice(0, 7)}-01T00:00:00+05:30`)
    const lastOfPrevMonth = new Date(firstOfThisMonth.getTime() - 24 * 60 * 60 * 1000)
    endStr = toKolkataDateStr(lastOfPrevMonth)
    startStr = `${endStr.slice(0, 7)}-01`
  }

  const start = new Date(`${startStr}T00:00:00+05:30`)
  const end = new Date(`${endStr}T23:59:59.999+05:30`)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    const error = new Error('Invalid date range')
    error.statusCode = 400
    throw error
  }

  if (start > end) {
    const error = new Error('Start date cannot be after end date')
    error.statusCode = 400
    throw error
  }

  const diffDays = Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1
  if (diffDays > MAX_RANGE_DAYS) {
    const error = new Error(`Date range cannot exceed ${MAX_RANGE_DAYS} days`)
    error.statusCode = 400
    throw error
  }

  // Previous equivalent period for KPI comparison
  const prevEndStr = shiftDateStr(startStr, -1)
  const prevStartStr = shiftDateStr(prevEndStr, -(diffDays - 1))
  const prevStart = new Date(`${prevStartStr}T00:00:00+05:30`)
  const prevEnd = new Date(`${prevEndStr}T23:59:59.999+05:30`)

  return {
    period,
    startStr,
    endStr,
    start,
    end,
    diffDays,
    prevStart,
    prevEnd
  }
}

const getProviderFilter = () => {
  const provider = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase()
  return provider === 'mock' ? 'mock' : 'razorpay'
}

const enumerateDateStrings = (startStr, endStr) => {
  const dates = []
  let curr = startStr
  while (curr <= endStr) {
    dates.push(curr)
    curr = shiftDateStr(curr, 1)
  }
  return dates
}

const paiseToRupees = (paise = 0) => Number(((paise || 0) / 100).toFixed(2))

const computeChangePercent = (current, previous) => {
  if (!previous || previous === 0) {
    return null
  }
  return Math.round(((current - previous) / previous) * 1000) / 10
}

export const getFinancialSummary = async (start, end, provider) => {
  const [grossAgg, refundAgg, refundStatusAgg, aovAgg] = await Promise.all([
    Payment.aggregate([
      {
        $match: {
          provider,
          status: 'successful',
          paidAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: null,
          grossPaise: { $sum: '$amountPaise' },
          count: { $sum: 1 }
        }
      }
    ]),
    Payment.aggregate([
      {
        $match: {
          provider,
          refundStatus: { $in: ['processed', 'refunded'] },
          refundedAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: null,
          refundedPaise: { $sum: '$refundAmountPaise' },
          count: { $sum: 1 }
        }
      }
    ]),
    Payment.aggregate([
      {
        $match: {
          provider,
          status: 'successful',
          paidAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: '$refundStatus',
          count: { $sum: 1 }
        }
      }
    ]),
    Order.aggregate([
      {
        $match: {
          placedAt: { $gte: start, $lte: end },
          status: { $in: ['placed', 'preparing', 'prepared', 'completed'] }
        }
      },
      {
        $group: {
          _id: null,
          avgPaise: { $avg: '$totalAmountPaise' },
          count: { $sum: 1 }
        }
      }
    ])
  ])

  const grossPaise = grossAgg[0]?.grossPaise || 0
  const refundedPaise = refundAgg[0]?.refundedPaise || 0
  const netPaise = Math.max(0, grossPaise - refundedPaise)
  const pendingRefunds =
    refundStatusAgg.find((r) => r._id === 'pending')?.count || 0
  const failedRefunds =
    refundStatusAgg.find((r) => r._id === 'failed')?.count || 0

  return {
    provider,
    isMockMode: provider === 'mock',
    isTestMode: provider === 'mock' || (provider === 'razorpay' && (process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_test_')),
    grossConfirmedPayments: paiseToRupees(grossPaise),
    totalRefunds: paiseToRupees(refundedPaise),
    netCollections: paiseToRupees(netPaise),
    successfulPaymentCount: grossAgg[0]?.count || 0,
    refundedCount: refundAgg[0]?.count || 0,
    pendingRefundCount: pendingRefunds,
    failedRefundCount: failedRefunds,
    averageOrderValue: paiseToRupees(aovAgg[0]?.avgPaise || 0)
  }
}

export const getSalesTrend = async (range) => {
  const provider = getProviderFilter()
  const { start, end, startStr, endStr } = range

  const [grossDaily, refundDaily] = await Promise.all([
    Payment.aggregate([
      {
        $match: {
          provider,
          status: 'successful',
          paidAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$paidAt',
              timezone: KOLKATA_TZ
            }
          },
          grossPaise: { $sum: '$amountPaise' }
        }
      }
    ]),
    Payment.aggregate([
      {
        $match: {
          provider,
          refundStatus: { $in: ['processed', 'refunded'] },
          refundedAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$refundedAt',
              timezone: KOLKATA_TZ
            }
          },
          refundPaise: { $sum: '$refundAmountPaise' }
        }
      }
    ])
  ])

  const grossMap = new Map(grossDaily.map((d) => [d._id, d.grossPaise]))
  const refundMap = new Map(refundDaily.map((d) => [d._id, d.refundPaise]))

  const dates = enumerateDateStrings(startStr, endStr)
  return dates.map((date) => {
    const grossPaise = grossMap.get(date) || 0
    const refundPaise = refundMap.get(date) || 0
    return {
      date,
      grossPayments: paiseToRupees(grossPaise),
      refunds: paiseToRupees(refundPaise),
      netCollections: paiseToRupees(Math.max(0, grossPaise - refundPaise))
    }
  })
}

export const getOrderAnalytics = async (range) => {
  const { start, end, startStr, endStr } = range

  const [dailyAgg, statusAgg, fulfilmentOrders] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          placedAt: { $gte: start, $lte: end },
          status: { $ne: 'pending_payment' }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$placedAt',
              timezone: KOLKATA_TZ
            }
          },
          paidOrders: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      }
    ]),
    Order.aggregate([
      {
        $match: {
          placedAt: { $gte: start, $lte: end },
          status: { $ne: 'pending_payment' }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]),
    Order.find({
      placedAt: { $gte: start, $lte: end },
      status: 'completed'
    })
      .select('placedAt completedAt statusHistory')
      .lean()
  ])

  const dailyMap = new Map(dailyAgg.map((d) => [d._id, d]))
  const dates = enumerateDateStrings(startStr, endStr)
  const dailyVolume = dates.map((date) => {
    const found = dailyMap.get(date)
    return {
      date,
      paidOrders: found?.paidOrders || 0,
      completed: found?.completed || 0,
      cancelled: found?.cancelled || 0
    }
  })

  const statusOrder = ['placed', 'preparing', 'prepared', 'completed', 'cancelled']
  const statusDistribution = statusOrder.map((status) => ({
    status,
    label: status.charAt(0).toUpperCase() + status.slice(1),
    count: statusAgg.find((s) => s._id === status)?.count || 0
  }))

  const totalPlaced = statusDistribution.reduce((sum, s) => sum + s.count, 0)
  const completedCount =
    statusDistribution.find((s) => s.status === 'completed')?.count || 0
  const cancelledCount =
    statusDistribution.find((s) => s.status === 'cancelled')?.count || 0
  const activeCount = totalPlaced - completedCount - cancelledCount

  // Preparation, pickup wait, and total fulfilment time from statusHistory
  let prepTotalMin = 0
  let prepCount = 0
  let waitTotalMin = 0
  let waitCount = 0
  let fulfilTotalMin = 0
  let fulfilCount = 0

  for (const order of fulfilmentOrders) {
    const history = order.statusHistory || []
    const preparingEntry = history.find((h) => h.newStatus === 'preparing')
    const preparedEntry = history.find((h) => h.newStatus === 'prepared')
    const completedEntry = history.find((h) => h.newStatus === 'completed')

    if (preparingEntry?.updatedAt && preparedEntry?.updatedAt) {
      const diff =
        (new Date(preparedEntry.updatedAt) -
          new Date(preparingEntry.updatedAt)) /
        60000
      if (diff >= 0 && diff < 24 * 60) {
        prepTotalMin += diff
        prepCount += 1
      }
    }

    const doneTime = completedEntry?.updatedAt || order.completedAt
    if (preparedEntry?.updatedAt && doneTime) {
      const diff =
        (new Date(doneTime) - new Date(preparedEntry.updatedAt)) / 60000
      if (diff >= 0 && diff < 24 * 60) {
        waitTotalMin += diff
        waitCount += 1
      }
    }

    if (order.placedAt && doneTime) {
      const diff = (new Date(doneTime) - new Date(order.placedAt)) / 60000
      if (diff >= 0 && diff < 24 * 60) {
        fulfilTotalMin += diff
        fulfilCount += 1
      }
    }
  }

  return {
    summary: {
      totalPlaced,
      active: activeCount,
      completed: completedCount,
      cancelled: cancelledCount,
      completionRate: totalPlaced
        ? Math.round((completedCount / totalPlaced) * 1000) / 10
        : 0,
      cancellationRate: totalPlaced
        ? Math.round((cancelledCount / totalPlaced) * 1000) / 10
        : 0,
      avgPreparationMinutes: prepCount
        ? Math.round((prepTotalMin / prepCount) * 10) / 10
        : null,
      avgPickupWaitMinutes: waitCount
        ? Math.round((waitTotalMin / waitCount) * 10) / 10
        : null,
      avgFulfilmentMinutes: fulfilCount
        ? Math.round((fulfilTotalMin / fulfilCount) * 10) / 10
        : null
    },
    dailyVolume,
    statusDistribution
  }
}

export const getProductAndCategoryAnalytics = async (range) => {
  const { start, end } = range

  const [productAgg, categoryAgg] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          status: 'completed',
          completedAt: { $gte: start, $lte: end }
        }
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItemId',
          name: { $last: '$items.name' },
          category: { $last: '$items.category' },
          quantitySold: { $sum: '$items.quantity' },
          totalSalesPaise: { $sum: '$items.itemTotalPaise' },
          orderIds: { $addToSet: '$_id' }
        }
      },
      {
        $project: {
          menuItemId: '$_id',
          name: 1,
          category: 1,
          quantitySold: 1,
          totalSalesPaise: 1,
          orderCount: { $size: '$orderIds' }
        }
      },
      { $sort: { quantitySold: -1, totalSalesPaise: -1 } }
    ]),
    Order.aggregate([
      {
        $match: {
          status: 'completed',
          completedAt: { $gte: start, $lte: end }
        }
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.category',
          quantitySold: { $sum: '$items.quantity' },
          totalSalesPaise: { $sum: '$items.itemTotalPaise' }
        }
      },
      { $sort: { totalSalesPaise: -1 } }
    ])
  ])

  const grandTotalSalesPaise = productAgg.reduce(
    (sum, p) => sum + p.totalSalesPaise,
    0
  )

  const products = productAgg.map((p) => ({
    menuItemId: p.menuItemId,
    name: p.name,
    category: p.category,
    quantitySold: p.quantitySold,
    orderCount: p.orderCount,
    totalSales: paiseToRupees(p.totalSalesPaise),
    salesSharePercent: grandTotalSalesPaise
      ? Math.round((p.totalSalesPaise / grandTotalSalesPaise) * 1000) / 10
      : 0
  }))

  const categories = ['Snacks', 'Main Course', 'Beverages', 'Desserts'].map(
    (cat) => {
      const found = categoryAgg.find((c) => c._id === cat)
      return {
        category: cat,
        quantitySold: found?.quantitySold || 0,
        totalSales: paiseToRupees(found?.totalSalesPaise || 0)
      }
    }
  )

  return {
    products,
    bestSelling: products.slice(0, 10),
    categories
  }
}

export const getPeakHoursAnalytics = async (range) => {
  const { start, end } = range

  const hoursAgg = await Order.aggregate([
    {
      $match: {
        placedAt: { $gte: start, $lte: end },
        status: { $ne: 'pending_payment' }
      }
    },
    {
      $group: {
        _id: {
          $hour: {
            date: '$placedAt',
            timezone: KOLKATA_TZ
          }
        },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ])

  const hourMap = new Map(hoursAgg.map((h) => [h._id, h.orders]))
  const formatHourLabel = (hour) => {
    const suffix = hour >= 12 ? 'PM' : 'AM'
    const h12 = hour % 12 === 0 ? 12 : hour % 12
    return `${h12} ${suffix}`
  }

  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: formatHourLabel(hour),
    orders: hourMap.get(hour) || 0
  })).filter((h) => h.orders > 0 || (h.hour >= 8 && h.hour <= 20))
}

export const getUserAnalytics = async (range) => {
  const { start, end, startStr, endStr } = range

  const [
    totalStudents,
    activeStudents,
    newStudents,
    activeStaff,
    activeAdmins,
    uniqueOrderingStudents,
    registrationTrendAgg
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'student', isActive: true }),
    User.countDocuments({
      role: 'student',
      createdAt: { $gte: start, $lte: end }
    }),
    User.countDocuments({ role: 'staff', isActive: true }),
    User.countDocuments({ role: 'admin', isActive: true }),
    Order.distinct('studentId', {
      placedAt: { $gte: start, $lte: end },
      status: { $ne: 'pending_payment' }
    }),
    User.aggregate([
      {
        $match: {
          role: 'student',
          createdAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: KOLKATA_TZ
            }
          },
          count: { $sum: 1 }
        }
      }
    ])
  ])

  const regMap = new Map(registrationTrendAgg.map((r) => [r._id, r.count]))
  const registrationTrend = enumerateDateStrings(startStr, endStr).map(
    (date) => ({
      date,
      registrations: regMap.get(date) || 0
    })
  )

  return {
    lifetime: {
      totalStudents,
      activeStudents,
      activeStaff,
      activeAdmins
    },
    period: {
      newStudentRegistrations: newStudents,
      uniqueOrderingStudents: uniqueOrderingStudents.length
    },
    registrationTrend
  }
}

export const getAnalyticsOverview = async (range) => {
  const provider = getProviderFilter()
  const { start, end, prevStart, prevEnd } = range

  const [
    financial,
    prevFinancial,
    orderAnalytics,
    prevOrderCount,
    feedbackStats,
    userAnalytics
  ] = await Promise.all([
    getFinancialSummary(start, end, provider),
    getFinancialSummary(prevStart, prevEnd, provider),
    getOrderAnalytics(range),
    Order.countDocuments({
      placedAt: { $gte: prevStart, $lte: prevEnd },
      status: { $ne: 'pending_payment' }
    }),
    getFeedbackStats({
      matchFilter: { createdAt: { $gte: start, $lte: end } }
    }),
    getUserAnalytics(range)
  ])

  return {
    range: {
      period: range.period,
      startDate: range.startStr,
      endDate: range.endStr,
      days: range.diffDays
    },
    financial,
    comparison: {
      grossChangePercent: computeChangePercent(
        financial.grossConfirmedPayments,
        prevFinancial.grossConfirmedPayments
      ),
      netChangePercent: computeChangePercent(
        financial.netCollections,
        prevFinancial.netCollections
      ),
      ordersChangePercent: computeChangePercent(
        orderAnalytics.summary.totalPlaced,
        prevOrderCount
      )
    },
    orders: orderAnalytics.summary,
    uniqueOrderingStudents: userAnalytics.period.uniqueOrderingStudents,
    feedback: feedbackStats
  }
}
