import { formatTokenNumber } from '../../utils/formatters'

function TokenBadge({ tokenNumber, size = 'md' }) {
  const sizeClass =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-lg font-bold'
      : 'px-2.5 py-1 text-xs font-bold'

  return (
    <span
      className={`inline-flex items-center rounded-lg bg-red-50 text-[#D32F2F] border border-red-200 tracking-tight ${sizeClass}`}
    >
      Token {formatTokenNumber(tokenNumber)}
    </span>
  )
}

export default TokenBadge
