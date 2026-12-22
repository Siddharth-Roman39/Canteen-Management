import Select from '../common/Select'
import Input from '../common/Input'

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'custom', label: 'Custom Range' }
]

function DateRangeFilter({
  period,
  onPeriodChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange
}) {
  return (
    <div className="flex flex-wrap items-end gap-2.5">
      <div className="w-40">
        <Select
          value={period}
          onChange={(e) => onPeriodChange(e.target.value)}
          options={PERIOD_OPTIONS}
          aria-label="Date range preset"
        />
      </div>

      {period === 'custom' && (
        <>
          <div className="w-40">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              aria-label="Start date"
            />
          </div>
          <div className="w-40">
            <Input
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              aria-label="End date"
            />
          </div>
        </>
      )}
    </div>
  )
}

export default DateRangeFilter
