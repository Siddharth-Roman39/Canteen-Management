import { useState } from 'react'
import { ShoppingCart, UtensilsCrossed } from 'lucide-react'
import StatusBadge from '../common/StatusBadge'
import Button from '../common/Button'
import QuantitySelector from '../cart/QuantitySelector'
import { formatCurrency, resolveAssetUrl } from '../../utils/formatters'
import { MAX_ITEM_QUANTITY } from '../../context/CartContext'

function MenuCard({
  item,
  cartQuantity = 0,
  onAddToCart,
  onIncrease,
  onDecrease
}) {
  const [imgError, setImgError] = useState(false)
  const imageSrc = resolveAssetUrl(item.imageUrl)

  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden shadow-2xs hover:shadow-sm transition-shadow flex flex-col">
      <div className="relative h-44 bg-[#F8FAFC] overflow-hidden">
        {imageSrc && !imgError ? (
          <img
            src={resolveAssetUrl(item.imageUrl, { width: 640 })}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover ${
              !item.isAvailable ? 'grayscale opacity-75' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#94A3B8]">
            <UtensilsCrossed className="w-9 h-9 mb-1.5" />
            <span className="text-xs">No image</span>
          </div>
        )}

        <div className="absolute top-3 left-3">
          <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-white/95 text-[#1F2937] border border-[#E5E7EB]">
            {item.category}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <StatusBadge
            label={item.isAvailable ? 'Available' : 'Unavailable'}
            variant={item.isAvailable ? 'success' : 'danger'}
          />
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#1F2937] text-base leading-snug line-clamp-1">
            {item.name}
          </h3>
          <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9]">
          <span className="text-lg font-bold text-[#1F2937]">
            {formatCurrency(item.price)}
          </span>

          {item.isAvailable && cartQuantity > 0 && onIncrease && onDecrease ? (
            <QuantitySelector
              quantity={cartQuantity}
              max={MAX_ITEM_QUANTITY}
              onIncrease={() => onIncrease(item._id)}
              onDecrease={() => onDecrease(item._id)}
              size="sm"
            />
          ) : (
            <Button
              size="sm"
              variant={item.isAvailable ? 'primary' : 'secondary'}
              disabled={!item.isAvailable}
              onClick={() => onAddToCart?.(item)}
            >
              <ShoppingCart className="w-4 h-4" />
              {item.isAvailable ? 'Add to Cart' : 'Sold Out'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default MenuCard
