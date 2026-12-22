import { AlertCircle, RotateCcw } from 'lucide-react'
import Button from './Button'

function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data. Please try again.',
  onRetry = null
}) {
  return (
    <div className="bg-white rounded-xl border border-red-200 py-10 px-6 text-center">
      <div className="w-12 h-12 rounded-full bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-[#1F2937]">{title}</h3>
      <p className="text-sm text-[#64748B] mt-1 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <div className="mt-5 flex justify-center">
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw className="w-4 h-4" />
            Retry
          </Button>
        </div>
      )}
    </div>
  )
}

export default ErrorState
