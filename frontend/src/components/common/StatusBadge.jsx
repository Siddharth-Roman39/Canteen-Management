const VARIANT_CLASSES = {
  success: 'bg-green-50 text-[#16A34A] border-green-200',
  danger: 'bg-red-50 text-[#DC2626] border-red-200',
  warning: 'bg-amber-50 text-[#B45309] border-amber-200',
  neutral: 'bg-slate-100 text-[#475569] border-slate-200',
  primary: 'bg-red-50 text-[#D32F2F] border-red-200'
}

function StatusBadge({ label, variant = 'neutral' }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      }`}
    >
      {label}
    </span>
  )
}

export default StatusBadge
