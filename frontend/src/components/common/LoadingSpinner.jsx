import { Loader2 } from 'lucide-react'

const SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8'
}

function LoadingSpinner({ size = 'md', label = '' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-6">
      <Loader2
        className={`${SIZE_MAP[size] || SIZE_MAP.md} animate-spin text-[#D32F2F]`}
      />
      {label && <p className="text-sm text-[#64748B]">{label}</p>}
    </div>
  )
}

export default LoadingSpinner
