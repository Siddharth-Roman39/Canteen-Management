function AvailabilityToggle({
  checked,
  onChange,
  disabled = false,
  loading = false,
  label = ''
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || (checked ? 'Mark unavailable' : 'Mark available')}
      disabled={disabled || loading}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F]/40 disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? 'bg-[#16A34A]' : 'bg-slate-300'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

export default AvailabilityToggle
