import { Trash2, UtensilsCrossed, AlertTriangle } from 'lucide-react'
import QuantitySelector from './QuantitySelector'
import { formatCurrency, resolveAssetUrl } from '../../utils/formatters'
import { MAX_ITEM_QUANTITY } from '../../context/CartContext'

function CartItem({
  item,
  issue = null,
  onIncrease,
  onDecrease,
  onRemove
}) {
  const subtotal = (Math.round(item.unitPrice * 100) * item.quantity) / 100
  const isBlocked = issue?.type === 'deleted' || issue?.type === 'unavailable'

  return (
    <div
      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
        isBlocked ? 'bg-red-50/40' : 'bg-white'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
        <div className="w-16 h-16 rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] overflow-hidden flex items-center justify-center shrink-0">
          {item.imageUrl ? (
            <img
              src={resolveAssetUrl(item.imageUrl)}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <UtensilsCrossed className="w-5 h-5 text-[#94A3B8]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-sm text-[#1F2937] truncate">
            {item.name}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Unit Price: {formatCurrency(item.unitPrice)}
          </p>

          {issue && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] mt-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {issue.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
        <QuantitySelector
          quantity={item.quantity}
          max={MAX_ITEM_QUANTITY}
          onIncrease={() => onIncrease(item.menuItemId)}
          onDecrease={() => onDecrease(item.menuItemId)}
          disabled={isBlocked}
        />

        <div className="w-20 text-right">
          <p className="text-sm font-bold text-[#1F2937]">
            {formatCurrency(subtotal)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRemove(item.menuItemId)}
          aria-label={`Remove ${item.name}`}
          className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

export default CartItem
