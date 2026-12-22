import { useState } from 'react'
import { CheckCircle2, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import Textarea from '../../components/common/Textarea'
import StarRating from '../../components/feedback/StarRating'
import { submitFeedback } from '../../services/feedbackService'

const CATEGORIES = [
  { key: 'foodQuality', label: 'Food Quality' },
  { key: 'taste', label: 'Taste' },
  { key: 'cleanliness', label: 'Cleanliness and Hygiene' },
  { key: 'serviceSpeed', label: 'Service Speed' },
  { key: 'overallExperience', label: 'Overall Experience' }
]

const EMPTY_RATINGS = {
  foodQuality: 0,
  taste: 0,
  cleanliness: 0,
  serviceSpeed: 0,
  overallExperience: 0
}

function StudentFeedback() {
  const [ratings, setRatings] = useState(EMPTY_RATINGS)
  const [suggestions, setSuggestions] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleRatingChange = (key, value) => {
    setRatings((prev) => ({ ...prev, [key]: value }))
    setSubmitted(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const missing = CATEGORIES.find((c) => !ratings[c.key])
    if (missing) {
      toast.error(`Please select a rating for ${missing.label}`)
      return
    }

    if (suggestions.length > 1000) {
      toast.error('Suggestions cannot exceed 1000 characters')
      return
    }

    setSubmitting(true)
    try {
      await submitFeedback({
        ratings,
        suggestions: suggestions.trim()
      })
      toast.success('Thank you for your feedback!')
      setRatings(EMPTY_RATINGS)
      setSuggestions('')
      setSubmitted(true)
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to submit feedback'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageHeader
        title="Share Your Feedback"
        description="Help us improve your canteen experience."
      />

      {submitted && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-center gap-3 text-sm text-green-900">
          <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
          <span>
            Thank you! Your feedback has been submitted to the canteen team.
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-5 shadow-2xs"
      >
        <div className="space-y-4">
          {CATEGORIES.map((category) => (
            <div
              key={category.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#F1F5F9] last:border-0 last:pb-0"
            >
              <label className="text-sm font-medium text-[#1F2937]">
                {category.label}
                <span className="text-[#DC2626] ml-0.5">*</span>
              </label>
              <StarRating
                label={category.label}
                value={ratings[category.key]}
                onChange={(val) => handleRatingChange(category.key, val)}
              />
            </div>
          ))}
        </div>

        <Textarea
          label="Additional Suggestions (Optional)"
          value={suggestions}
          onChange={(e) => setSuggestions(e.target.value.slice(0, 1000))}
          placeholder="Tell us what we are doing well or what we can improve..."
          rows={4}
          hint={`${suggestions.length}/1000 characters`}
        />

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={submitting}>
            <Send className="w-4 h-4" />
            Submit Feedback
          </Button>
        </div>
      </form>
    </div>
  )
}

export default StudentFeedback
