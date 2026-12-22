import { useState } from 'react'
import { Star } from 'lucide-react'

const RATING_LABELS = {
  1: 'Very Poor',
  2: 'Poor',
  3: 'Average',
  4: 'Good',
  5: 'Excellent'
}

function StarRating({
  value = 0,
  onChange = null,
  readOnly = false,
  size = 'md',
  label = ''
}) {
  const [hovered, setHovered] = useState(0)

  const activeValue = readOnly ? value : hovered || value
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div
        className="inline-flex items-center gap-1"
        role={readOnly ? 'img' : 'radiogroup'}
        aria-label={label || `Rating ${value} out of 5`}
        onMouseLeave={() => {
          if (!readOnly) setHovered(0)
        }}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeValue
          if (readOnly) {
            return (
              <Star
                key={star}
                className={`${iconSize} ${
                  filled
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300'
                }`}
              />
            )
          }

          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star > 1 ? 's' : ''} - ${RATING_LABELS[star]}`}
              onMouseEnter={() => setHovered(star)}
              onClick={() => onChange?.(star)}
              className="p-0.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F]/40 transition"
            >
              <Star
                className={`${iconSize} transition-colors ${
                  filled
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 hover:text-amber-300'
                }`}
              />
            </button>
          )
        })}
      </div>

      {!readOnly && activeValue > 0 && (
        <span className="text-xs font-medium text-[#64748B]">
          {activeValue} Star{activeValue > 1 ? 's' : ''} —{' '}
          {RATING_LABELS[activeValue]}
        </span>
      )}
    </div>
  )
}

export default StarRating
