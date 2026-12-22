import Button from '../common/Button'
import { formatCurrency } from '../../utils/formatters'

function CartSummary({
  totalQuantity,
  subtotal,
  finalAmount,
  onCheckout,
  checkoutDisabled = false,
  loading = false,
  actionLabel = 'Proceed to Checkout'
}) {
  return (
    <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4 shadow-2xs">
      <h2 className="text-base font-semibold text-[#1F2937]">Order Summary</h2>

      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-[#64748B]">
          <span>Total Items</span>
          <span className="font-medium text-[#1F2937]">{totalQuantity}</span>
        </div>
        <div className="flex justify-between text-[#64748B]">
          <span>Estimated Subtotal</span>
          <span className="font-medium text-[#1F2937]">
            {formatCurrency(subtotal)}
          </span>
        </div>
        <div className="pt-2.5 border-t border-[#E5E7EB] flex justify-between items-center">
          <span className="font-semibold text-[#1F2937]">Estimated Total</span>
          <span className="text-lg font-bold text-[#D32F2F]">
            {formatCurrency(finalAmount)}
          </span>
        </div>
      </div>

      <Button
        className="w-full"
        onClick={onCheckout}
        disabled={checkoutDisabled}
        loading={loading}
      >
        {actionLabel}
      </Button>

      <p className="text-[11px] text-[#64748B] text-center">
        Final prices and availability are verified by the server before payment.
      </p>
    </div>
  )
}

export default CartSummary
