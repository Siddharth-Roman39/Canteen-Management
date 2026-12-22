import { Check } from 'lucide-react'

const STAGES = [
  { key: 'placed', label: 'Placed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'prepared', label: 'Prepared' },
  { key: 'completed', label: 'Completed' }
]

function OrderProgressTracker({ status }) {
  if (status === 'cancelled' || status === 'pending_payment') {
    return null
  }

  const currentIdx = STAGES.findIndex((s) => s.key === status)

  return (
    <div className="w-full py-2">
      <div className="flex items-center justify-between">
        {STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIdx || status === 'completed'
          const isCurrent = idx === currentIdx && status !== 'completed'

          return (
            <div
              key={stage.key}
              className="flex-1 flex flex-col items-center relative"
            >
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 right-1/2 w-full h-0.5 -z-0 ${
                    idx <= currentIdx ? 'bg-[#16A34A]' : 'bg-[#E5E7EB]'
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition ${
                  isCompleted
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : isCurrent
                    ? 'bg-[#D32F2F] text-white border-[#D32F2F] ring-4 ring-red-100'
                    : 'bg-white text-[#94A3B8] border-[#E5E7EB]'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </div>

              <span
                className={`mt-1.5 text-[11px] font-medium text-center ${
                  isCompleted
                    ? 'text-[#16A34A]'
                    : isCurrent
                    ? 'text-[#D32F2F] font-semibold'
                    : 'text-[#64748B]'
                }`}
              >
                {stage.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default OrderProgressTracker
