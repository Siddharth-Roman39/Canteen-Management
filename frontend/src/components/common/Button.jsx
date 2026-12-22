import { Loader2 } from 'lucide-react'

const VARIANT_CLASSES = {
  primary:
    'bg-[#D32F2F] text-white hover:bg-[#B71C1C] border border-transparent shadow-xs',
  secondary:
    'bg-white text-[#1F2937] hover:bg-[#F8FAFC] border border-[#E5E7EB]',
  danger:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent',
  ghost:
    'bg-transparent text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1F2937] border border-transparent'
}

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-5 py-3 text-sm gap-2'
}

function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F]/30 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
}

export default Button
