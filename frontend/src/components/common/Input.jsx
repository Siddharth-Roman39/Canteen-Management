import { useId } from 'react'

function Input({
  label,
  error,
  hint,
  id,
  className = '',
  rightElement = null,
  required = false,
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[#1F2937]"
        >
          {label}
          {required && <span className="text-[#DC2626] ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          required={required}
          className={`form-input ${rightElement ? 'pr-11' : ''} ${
            error ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20' : ''
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {rightElement}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
      {!error && hint && <p className="text-xs text-[#64748B]">{hint}</p>}
    </div>
  )
}

export default Input
