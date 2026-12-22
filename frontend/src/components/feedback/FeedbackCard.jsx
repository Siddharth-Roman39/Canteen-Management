import { CheckCheck } from 'lucide-react'
import Button from '../common/Button'
import StatusBadge from '../common/StatusBadge'
import StarRating from './StarRating'
import { formatDateTime } from '../../utils/formatters'

const RATING_CATEGORIES = [
  { key: 'foodQuality', label: 'Food Quality' },
  { key: 'taste', label: 'Taste' },
  { key: 'cleanliness', label: 'Cleanliness' },
  { key: 'serviceSpeed', label: 'Service Speed' },
  { key: 'overallExperience', label: 'Overall' }
]

function FeedbackCard({ feedback, onMarkRead, marking = false }) {
  const overall = feedback.ratings?.overallExperience || 0
  const isLowRated = overall > 0 && overall <= 2

  return (
    <div
      className={`bg-white rounded-xl border p-5 space-y-4 shadow-2xs ${
        isLowRated ? 'border-red-200' : 'border-[#E5E7EB]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-sm text-[#1F2937]">
              {feedback.studentId?.name || 'Student'}
            </h3>
            {isLowRated && (
              <StatusBadge label="Low Rating" variant="danger" />
            )}
            {feedback.isRead && (
              <StatusBadge label="Read" variant="neutral" />
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            {formatDateTime(feedback.createdAt)}
          </p>
        </div>

        {!feedback.isRead && onMarkRead && (
          <Button
            size="sm"
            variant="secondary"
            loading={marking}
            onClick={() => onMarkRead(feedback._id)}
          >
            <CheckCheck className="w-4 h-4" />
            Mark as Read
          </Button>
        )}
      </div>

      {/* Category Ratings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        {RATING_CATEGORIES.map((cat) => (
          <div
            key={cat.key}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]"
          >
            <span className="text-xs font-medium text-[#475569]">
              {cat.label}
            </span>
            <StarRating
              value={feedback.ratings?.[cat.key] || 0}
              readOnly
              size="sm"
            />
          </div>
        ))}
      </div>

      {feedback.suggestions ? (
        <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm text-[#1F2937] whitespace-pre-wrap">
          {feedback.suggestions}
        </div>
      ) : (
        <p className="text-xs italic text-[#94A3B8]">
          No additional suggestions provided.
        </p>
      )}
    </div>
  )
}

export default FeedbackCard
