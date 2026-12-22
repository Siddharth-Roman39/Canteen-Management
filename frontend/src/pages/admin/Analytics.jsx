import { useEffect, useState } from 'react'
import {
  IndianRupee,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Users,
  Star,
  Download,
  RefreshCw,
  ShieldAlert
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import Button from '../../components/common/Button'
import SearchBar from '../../components/common/SearchBar'
import Select from '../../components/common/Select'
import DataTable from '../../components/common/DataTable'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import ErrorState from '../../components/common/ErrorState'
import DateRangeFilter from '../../components/analytics/DateRangeFilter'
import {
  RevenueTrendChart,
  OrderVolumeChart,
  OrderStatusPieChart,
  CategorySalesChart,
  BestSellingItemsChart,
  PeakHoursChart,
  FeedbackAveragesChart,
  RatingDistributionChart
} from '../../components/analytics/AnalyticsCharts'
import {
  getAnalyticsOverview,
  getSalesTrend,
  getOrderAnalytics,
  getProductAnalytics,
  getPeakHours,
  getUserAnalytics,
  exportAnalyticsReport
} from '../../services/analyticsService'
import { MENU_CATEGORIES } from '../../services/menuService'
import { formatCurrency } from '../../utils/formatters'

const REPORT_TYPES = [
  {
    key: 'sales',
    title: 'Sales & Payments Report',
    description: 'Confirmed payments, providers, refunds, and dates.'
  },
  {
    key: 'orders',
    title: 'Order Report',
    description: 'Orders, tokens, statuses, and cancellation reasons.'
  },
  {
    key: 'products',
    title: 'Menu Item Performance',
    description: 'Quantity sold, completed orders, and sales share.'
  },
  {
    key: 'feedback',
    title: 'Feedback Summary Report',
    description: 'Ratings by category and read status (no emails).'
  }
]

const formatDelta = (value) => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null
  }
  return `${value >= 0 ? '+' : ''}${value}% vs previous period`
}

function Analytics() {
  const [period, setPeriod] = useState('last_7_days')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exportingType, setExportingType] = useState('')

  const [overview, setOverview] = useState(null)
  const [salesTrend, setSalesTrend] = useState([])
  const [orderData, setOrderData] = useState(null)
  const [productData, setProductData] = useState(null)
  const [peakHours, setPeakHours] = useState([])
  const [userData, setUserData] = useState(null)

  const [productSearch, setProductSearch] = useState('')
  const [productCategory, setProductCategory] = useState('all')
  const [productSort, setProductSort] = useState('qty')

  const queryParams =
    period === 'custom' && startDate && endDate
      ? { period, startDate, endDate }
      : { period: period === 'custom' ? 'last_7_days' : period }

  useEffect(() => {
    if (period === 'custom' && (!startDate || !endDate)) {
      return
    }

    let active = true
    const load = async () => {
      try {
        const params =
          period === 'custom'
            ? { period, startDate, endDate }
            : { period }

        const [
          overviewRes,
          salesRes,
          ordersRes,
          productsRes,
          peakRes,
          usersRes
        ] = await Promise.all([
          getAnalyticsOverview(params),
          getSalesTrend(params),
          getOrderAnalytics(params),
          getProductAnalytics(params),
          getPeakHours(params),
          getUserAnalytics(params)
        ])

        if (!active) return
        setOverview(overviewRes.data)
        setSalesTrend(salesRes.data || [])
        setOrderData(ordersRes.data)
        setProductData(productsRes.data)
        setPeakHours(peakRes.data || [])
        setUserData(usersRes.data)
        setError('')
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load analytics data'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [period, startDate, endDate, reloadKey])

  const handleExport = async (reportType) => {
    setExportingType(reportType)
    try {
      await exportAnalyticsReport({ ...queryParams, reportType })
      toast.success('CSV report downloaded')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to export report')
    } finally {
      setExportingType('')
    }
  }

  const filteredProducts = (productData?.products || [])
    .filter((p) => {
      const matchesSearch =
        !productSearch.trim() ||
        p.name.toLowerCase().includes(productSearch.trim().toLowerCase())
      const matchesCat =
        productCategory === 'all' || p.category === productCategory
      return matchesSearch && matchesCat
    })
    .sort((a, b) =>
      productSort === 'sales'
        ? b.totalSales - a.totalSales
        : b.quantitySold - a.quantitySold
    )

  const financial = overview?.financial || {}
  const orderSummary = orderData?.summary || {}
  const feedback = overview?.feedback || {
    totalSubmissions: 0,
    averages: {},
    distribution: []
  }

  const productColumns = [
    { key: 'name', header: 'Food Item' },
    { key: 'category', header: 'Category' },
    { key: 'quantitySold', header: 'Qty Sold' },
    { key: 'orderCount', header: 'Completed Orders' },
    {
      key: 'totalSales',
      header: 'Fulfilled Sales',
      render: (r) => (
        <span className="font-semibold">{formatCurrency(r.totalSales)}</span>
      )
    },
    {
      key: 'salesSharePercent',
      header: 'Share (%)',
      render: (r) => `${r.salesSharePercent.toFixed(1)}%`
    }
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <PageHeader
        title="Analytics & Reports"
        description="Real-time operational, sales, menu, and feedback analytics from MongoDB."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <DateRangeFilter
              period={period}
              onPeriodChange={setPeriod}
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setLoading(true)
                setReloadKey((k) => k + 1)
              }}
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Test / Mock Payment Notice */}
      {financial.isTestMode && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-sm text-amber-950">
          <ShieldAlert className="w-4 h-4 text-[#F59E0B] shrink-0" />
          <span>
            <strong>
              {financial.isMockMode
                ? 'Development Mode (Mock Payments)'
                : 'Razorpay Test Mode'}
            </strong>{' '}
            — Analytics are based on non-live test transactions and are not real
            financial revenue.
          </span>
        </div>
      )}

      {loading ? (
        <SkeletonLoader variant="stats" count={8} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true)
            setReloadKey((k) => k + 1)
          }}
        />
      ) : (
        <>
          {/* KPI Overview */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Gross Confirmed Payments"
              value={formatCurrency(financial.grossConfirmedPayments ?? 0)}
              subtitle={formatDelta(overview?.comparison?.grossChangePercent)}
              icon={IndianRupee}
            />
            <StatCard
              title="Net Collections"
              value={formatCurrency(financial.netCollections ?? 0)}
              subtitle={formatDelta(overview?.comparison?.netChangePercent)}
              icon={TrendingUp}
              tone="success"
            />
            <StatCard
              title="Total Refunds"
              value={formatCurrency(financial.totalRefunds ?? 0)}
              subtitle={`${financial.refundedCount ?? 0} refunded`}
              icon={XCircle}
              tone="warning"
            />
            <StatCard
              title="Average Order Value"
              value={formatCurrency(financial.averageOrderValue ?? 0)}
              subtitle="Paid non-cancelled orders"
              icon={IndianRupee}
              tone="neutral"
            />
            <StatCard
              title="Total Paid Orders"
              value={orderSummary.totalPlaced ?? 0}
              subtitle={formatDelta(overview?.comparison?.ordersChangePercent)}
              icon={ShoppingBag}
            />
            <StatCard
              title="Completed Orders"
              value={orderSummary.completed ?? 0}
              subtitle={`${orderSummary.completionRate ?? 0}% completion rate`}
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              title="Unique Ordering Students"
              value={overview?.uniqueOrderingStudents ?? 0}
              subtitle={`${userData?.lifetime?.totalStudents ?? 0} registered lifetime`}
              icon={Users}
              tone="neutral"
            />
            <StatCard
              title="Avg Overall Rating"
              value={
                feedback.totalSubmissions > 0
                  ? `${feedback.averages?.overallExperience ?? 0} / 5`
                  : '—'
              }
              subtitle={`${feedback.totalSubmissions} feedback submissions`}
              icon={Star}
              tone="warning"
            />
          </section>

          {/* Sales & Order Volume Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenueTrendChart data={salesTrend} />
            <OrderVolumeChart data={orderData?.dailyVolume || []} />
          </section>

          {/* Order Analysis & Fulfilment Times */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <OrderStatusPieChart data={orderData?.statusDistribution || []} />
            <div className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#1F2937]">
                Order Performance &amp; Fulfilment Times
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Completion Rate</p>
                  <p className="text-xl font-bold text-[#16A34A] mt-1">
                    {orderSummary.completionRate ?? 0}%
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Cancellation Rate</p>
                  <p className="text-xl font-bold text-[#DC2626] mt-1">
                    {orderSummary.cancellationRate ?? 0}%
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Active Orders</p>
                  <p className="text-xl font-bold text-[#1F2937] mt-1">
                    {orderSummary.active ?? 0}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Avg Prep Time</p>
                  <p className="text-xl font-bold text-[#1F2937] mt-1">
                    {orderSummary.avgPreparationMinutes !== null
                      ? `${orderSummary.avgPreparationMinutes} min`
                      : 'N/A'}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Avg Pickup Wait</p>
                  <p className="text-xl font-bold text-[#1F2937] mt-1">
                    {orderSummary.avgPickupWaitMinutes !== null
                      ? `${orderSummary.avgPickupWaitMinutes} min`
                      : 'N/A'}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                  <p className="text-xs text-[#64748B]">Avg Total Fulfilment</p>
                  <p className="text-xl font-bold text-[#1F2937] mt-1">
                    {orderSummary.avgFulfilmentMinutes !== null
                      ? `${orderSummary.avgFulfilmentMinutes} min`
                      : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Menu Performance & Peak Hours */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategorySalesChart data={productData?.categories || []} />
            <BestSellingItemsChart data={productData?.bestSelling || []} />
          </section>

          <PeakHoursChart data={peakHours} />

          {/* Menu Item Performance Table */}
          <section className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Menu Item Performance Report
              </h2>
              <div className="flex flex-wrap gap-2">
                <SearchBar
                  value={productSearch}
                  onChange={setProductSearch}
                  placeholder="Search item..."
                  className="w-48"
                />
                <Select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...MENU_CATEGORIES.map((c) => ({ value: c, label: c }))
                  ]}
                />
                <Select
                  value={productSort}
                  onChange={(e) => setProductSort(e.target.value)}
                  options={[
                    { value: 'qty', label: 'Sort: Qty Sold' },
                    { value: 'sales', label: 'Sort: Sales Amount' }
                  ]}
                />
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#E5E7EB] p-8 text-center text-sm text-[#64748B]">
                No completed item sales found for the selected period.
              </div>
            ) : (
              <DataTable
                columns={productColumns}
                data={filteredProducts}
                keyExtractor={(r) => String(r.menuItemId || r.name)}
              />
            )}
          </section>

          {/* Feedback Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <FeedbackAveragesChart
              averages={feedback.averages}
              total={feedback.totalSubmissions}
            />
            <RatingDistributionChart
              distribution={feedback.distribution}
              total={feedback.totalSubmissions}
            />
          </section>

          {/* CSV Report Exports */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Export CSV Reports
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {REPORT_TYPES.map((rep) => (
                <div
                  key={rep.key}
                  className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="font-semibold text-sm text-[#1F2937]">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1">
                      {rep.description}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={exportingType === rep.key}
                    onClick={() => handleExport(rep.key)}
                  >
                    <Download className="w-4 h-4" />
                    Download CSV
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default Analytics
