import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts'
import { formatCurrency } from '../../utils/formatters'

const STATUS_COLORS = {
  placed: '#F59E0B',
  preparing: '#D32F2F',
  prepared: '#3B82F6',
  completed: '#16A34A',
  cancelled: '#64748B'
}

function ChartCard({ title, subtitle, children, empty = false, emptyText = 'No data for the selected period.' }) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-2xs flex flex-col">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#1F2937]">{title}</h3>
        {subtitle && (
          <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
        )}
      </div>
      {empty ? (
        <div className="h-60 flex items-center justify-center text-sm text-[#94A3B8] border border-dashed border-[#E5E7EB] rounded-lg">
          {emptyText}
        </div>
      ) : (
        <div className="h-64 w-full">{children}</div>
      )}
    </div>
  )
}

export function RevenueTrendChart({ data = [] }) {
  const hasData = data.some(
    (d) => d.grossPayments > 0 || d.refunds > 0 || d.netCollections > 0
  )

  return (
    <ChartCard
      title="Revenue & Collections Trend"
      subtitle="Gross confirmed payments, refunds, and net collections (INR)"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip formatter={(val) => formatCurrency(val)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area
            type="monotone"
            dataKey="grossPayments"
            name="Gross Payments"
            stroke="#D32F2F"
            fill="#FEE2E2"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="netCollections"
            name="Net Collections"
            stroke="#16A34A"
            fill="#DCFCE7"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="refunds"
            name="Refunds"
            stroke="#F59E0B"
            fill="#FEF3C7"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function OrderVolumeChart({ data = [] }) {
  const hasData = data.some(
    (d) => d.paidOrders > 0 || d.completed > 0 || d.cancelled > 0
  )

  return (
    <ChartCard
      title="Daily Order Volume"
      subtitle="Paid orders, completed orders, and cancelled orders"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="paidOrders" name="Paid Orders" fill="#D32F2F" radius={[4, 4, 0, 0]} />
          <Bar dataKey="completed" name="Completed" fill="#16A34A" radius={[4, 4, 0, 0]} />
          <Bar dataKey="cancelled" name="Cancelled" fill="#94A3B8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function OrderStatusPieChart({ data = [] }) {
  const nonZero = data.filter((d) => d.count > 0)

  return (
    <ChartCard
      title="Order Status Distribution"
      subtitle="Operational orders placed in selected period"
      empty={nonZero.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {nonZero.map((entry) => (
              <Cell
                key={entry.status}
                fill={STATUS_COLORS[entry.status] || '#64748B'}
              />
            ))}
          </Pie>
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function CategorySalesChart({ data = [] }) {
  const hasData = data.some((d) => d.totalSales > 0)

  return (
    <ChartCard
      title="Category-wise Sales"
      subtitle="Completed order item snapshots (INR)"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip formatter={(val) => formatCurrency(val)} />
          <Bar dataKey="totalSales" name="Sales (INR)" fill="#D32F2F" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function BestSellingItemsChart({ data = [] }) {
  return (
    <ChartCard
      title="Best-Selling Food Items"
      subtitle="Top 10 items by quantity sold (completed orders)"
      empty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis
            dataKey="name"
            type="category"
            width={110}
            tick={{ fontSize: 11, fill: '#1F2937' }}
          />
          <Tooltip />
          <Bar dataKey="quantitySold" name="Units Sold" fill="#D32F2F" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function PeakHoursChart({ data = [] }) {
  const hasData = data.some((d) => d.orders > 0)

  return (
    <ChartCard
      title="Peak Ordering Hours (IST)"
      subtitle="Orders placed grouped by hour in Asia/Kolkata timezone"
      empty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip />
          <Bar dataKey="orders" name="Orders" fill="#F59E0B" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function FeedbackAveragesChart({ averages = null, total = 0 }) {
  const chartData = [
    { category: 'Food Quality', rating: averages?.foodQuality || 0 },
    { category: 'Taste', rating: averages?.taste || 0 },
    { category: 'Cleanliness', rating: averages?.cleanliness || 0 },
    { category: 'Service Speed', rating: averages?.serviceSpeed || 0 },
    { category: 'Overall', rating: averages?.overallExperience || 0 }
  ]

  return (
    <ChartCard
      title="Average Feedback Ratings"
      subtitle="Mean rating by category (scale 0–5)"
      empty={total === 0}
      emptyText="No feedback submitted in the selected period."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip />
          <Bar dataKey="rating" name="Avg Rating" fill="#16A34A" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RatingDistributionChart({ distribution = [], total = 0 }) {
  return (
    <ChartCard
      title="Overall Rating Distribution"
      subtitle="Count of feedback submissions by star rating"
      empty={total === 0}
      emptyText="No feedback submitted in the selected period."
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={distribution}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
          <Tooltip />
          <Bar dataKey="count" name="Submissions" fill="#F59E0B" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
