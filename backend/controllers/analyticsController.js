import {
  resolveDateRange,
  getAnalyticsOverview,
  getSalesTrend,
  getOrderAnalytics,
  getProductAndCategoryAnalytics,
  getPeakHoursAnalytics,
  getUserAnalytics
} from '../services/analyticsService.js'
import { getFeedbackStats } from '../services/feedbackService.js'
import { generateReportCsv } from '../services/reportService.js'

const parseRangeFromReq = (req) =>
  resolveDateRange({
    period: req.query.period || 'last_7_days',
    startDate: req.query.startDate || '',
    endDate: req.query.endDate || ''
  })

const handleError = (res, error, fallback) => {
  console.error(fallback, error.message)
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : fallback
  })
}

export const overview = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getAnalyticsOverview(range)
    res.status(200).json({
      success: true,
      message: 'Analytics overview fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load analytics overview')
  }
}

export const sales = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const trend = await getSalesTrend(range)
    res.status(200).json({
      success: true,
      message: 'Sales trend fetched successfully',
      data: trend
    })
  } catch (error) {
    handleError(res, error, 'Unable to load sales analytics')
  }
}

export const orders = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getOrderAnalytics(range)
    res.status(200).json({
      success: true,
      message: 'Order analytics fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load order analytics')
  }
}

export const products = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getProductAndCategoryAnalytics(range)
    res.status(200).json({
      success: true,
      message: 'Product analytics fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load product analytics')
  }
}

export const categories = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getProductAndCategoryAnalytics(range)
    res.status(200).json({
      success: true,
      message: 'Category analytics fetched successfully',
      data: data.categories
    })
  } catch (error) {
    handleError(res, error, 'Unable to load category analytics')
  }
}

export const peakHours = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getPeakHoursAnalytics(range)
    res.status(200).json({
      success: true,
      message: 'Peak hours fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load peak hours analytics')
  }
}

export const feedback = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getFeedbackStats({
      matchFilter: { createdAt: { $gte: range.start, $lte: range.end } }
    })
    res.status(200).json({
      success: true,
      message: 'Feedback analytics fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load feedback analytics')
  }
}

export const users = async (req, res) => {
  try {
    const range = parseRangeFromReq(req)
    const data = await getUserAnalytics(range)
    res.status(200).json({
      success: true,
      message: 'User analytics fetched successfully',
      data
    })
  } catch (error) {
    handleError(res, error, 'Unable to load user analytics')
  }
}

export const exportReport = async (req, res) => {
  try {
    const { reportType = 'sales' } = req.query
    const range = parseRangeFromReq(req)
    const { filename, csv } = await generateReportCsv(reportType, range)

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    )
    res.status(200).send(csv)
  } catch (error) {
    handleError(res, error, 'Unable to export report')
  }
}
