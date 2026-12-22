function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  muted = false
}) {
  const toneStyles = {
    default: 'bg-red-50 text-[#D32F2F]',
    success: 'bg-green-50 text-[#16A34A]',
    warning: 'bg-amber-50 text-[#F59E0B]',
    neutral: 'bg-slate-100 text-[#64748B]'
  }

  return (
    <div
      className={`bg-white rounded-xl border border-[#E5E7EB] p-5 shadow-2xs ${
        muted ? 'opacity-80' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            {title}
          </p>
          <p className="text-2xl font-bold text-[#1F2937] mt-1.5 truncate">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#64748B] mt-1">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              toneStyles[tone] || toneStyles.default
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  )
}

export default StatCard
