import { Minus, Plus } from 'lucide-react'

function QuantitySelector({
  quantity,
  onIncrease,
  onDecrease,
  max = 20,
  disabled = false,
  size = 'md'
}) {
  const btnSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8'
  const textSize = size === 'sm' ? 'w-6 text-xs' : 'w-8 text-sm'

  return (
    <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white overflow-hidden">
      <button
        type="button"
        onClick={onDecrease}
        disabled={disabled || quantity <= 0}
        aria-label="Decrease quantity"
        className={`${btnSize} flex items-center justify-center text-[#1F2937] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition`}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <span
        className={`${textSize} text-center font-semibold text-[#1F2937] select-none`}
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={disabled || quantity >= max}
        aria-label="Increase quantity"
        className={`${btnSize} flex items-center justify-center text-[#1F2937] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed transition`}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

export default QuantitySelector
