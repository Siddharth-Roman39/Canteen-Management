import { useId } from 'react'

function Textarea({
  label,
  error,
  hint,
  id,
  rows = 3,
  className = '',
  required = false,
  ...props
}) {
  const generatedId = useId()
  const textareaId = id || generatedId

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-[#1F2937]"
        >
          {label}
          {required && <span className="text-[#DC2626] ml-0.5">*</span>}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        className={`form-input resize-y ${
          error ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#64748B]">{hint}</p>}
    </div>
  )
}

export default Textarea
