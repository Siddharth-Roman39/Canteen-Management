import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShoppingCart,
  ArrowLeft,
  Trash2,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import EmptyState from '../../components/common/EmptyState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import CartItem from '../../components/cart/CartItem'
import CartSummary from '../../components/cart/CartSummary'
import { useCart } from '../../context/CartContext'
import { useSocket } from '../../context/SocketContext'
import { validateCart } from '../../services/orderService'

function Cart() {
  const navigate = useNavigate()
  const {
    items,
    totalQuantity,
    subtotal,
    finalAmount,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    syncPricesFromServer,
    clearCart
  } = useCart()
  const { socket, reconnectTick } = useSocket()

  const [issues, setIssues] = useState([])
  const [validatedData, setValidatedData] = useState(null)
  const [validating, setValidating] = useState(false)
  const [priceAckRequired, setPriceAckRequired] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [validationTick, setValidationTick] = useState(0)

  useEffect(() => {
    if (items.length === 0) {
      return
    }

    let active = true
    const runValidation = async () => {
      try {
        const response = await validateCart(
          items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            unitPrice: i.unitPrice
          }))
        )
        if (!active) return
        const data = response.data
        setValidatedData(data)
        setIssues(data.issues || [])
        const hasPriceChange = (data.issues || []).some(
          (iss) => iss.type === 'price_changed'
        )
        setPriceAckRequired(hasPriceChange)
      } catch {
        // Keep current cart usable even if transient validation call fails
      } finally {
        if (active) setValidating(false)
      }
    }

    runValidation()
    return () => {
      active = false
    }
  }, [items, validationTick, reconnectTick])

  const activeIssues = items.length === 0 ? [] : issues
  const activePriceAckRequired = items.length === 0 ? false : priceAckRequired

  useEffect(() => {
    if (!socket) return
    const triggerRevalidate = () => setValidationTick((t) => t + 1)
    socket.on('menu:updated', triggerRevalidate)
    socket.on('menu:availability-updated', triggerRevalidate)
    return () => {
      socket.off('menu:updated', triggerRevalidate)
      socket.off('menu:availability-updated', triggerRevalidate)
    }
  }, [socket])

  const hasBlockingIssues = activeIssues.some(
    (iss) => iss.type === 'deleted' || iss.type === 'unavailable'
  )

  const handleAcknowledgePrices = () => {
    if (validatedData?.items) {
      syncPricesFromServer(validatedData.items)
      setPriceAckRequired(false)
      setIssues((prev) => prev.filter((iss) => iss.type !== 'price_changed'))
      toast.success('Updated prices applied')
    }
  }

  const handleProceedToCheckout = () => {
    if (hasBlockingIssues) {
      toast.error('Please remove unavailable items before proceeding')
      return
    }
    if (activePriceAckRequired) {
      toast.error('Please acknowledge updated menu prices first')
      return
    }
    navigate('/student/checkout')
  }

  const getIssueForItem = (menuItemId) =>
    activeIssues.find((iss) => String(iss.menuItemId) === String(menuItemId)) || null

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shopping Cart"
        description="Review your selected items before proceeding to checkout."
        actions={
          items.length > 0 ? (
            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                onClick={() => navigate('/student/menu')}
              >
                <ArrowLeft className="w-4 h-4" />
                Continue Shopping
              </Button>
              <Button
                variant="ghost"
                className="text-[#DC2626] hover:bg-red-50"
                onClick={() => setClearDialogOpen(true)}
              >
                <Trash2 className="w-4 h-4" />
                Clear Cart
              </Button>
            </div>
          ) : null
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Add some delicious snacks, meals, or beverages from the canteen menu."
          action={
            <Button onClick={() => navigate('/student/menu')}>
              Browse Menu
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            {/* Warnings */}
            {hasBlockingIssues && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                <div className="text-sm text-[#1F2937]">
                  <p className="font-semibold text-[#DC2626]">
                    Some items in your cart are no longer available
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Please remove highlighted items before proceeding to checkout.
                  </p>
                </div>
              </div>
            )}

            {activePriceAckRequired && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 text-sm">
                  <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-900">
                      Menu price has changed
                    </p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      One or more items have updated prices. Acknowledge to
                      continue with the latest prices.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={handleAcknowledgePrices}
                  className="shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Accept Updated Prices
                </Button>
              </div>
            )}

            {/* Items List */}
            <div className="bg-white rounded-xl border border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-hidden shadow-2xs">
              {items.map((item) => (
                <CartItem
                  key={item.menuItemId}
                  item={item}
                  issue={getIssueForItem(item.menuItemId)}
                  onIncrease={increaseQuantity}
                  onDecrease={decreaseQuantity}
                  onRemove={removeItem}
                />
              ))}
            </div>
          </div>

          <div>
            <CartSummary
              totalQuantity={totalQuantity}
              subtotal={subtotal}
              finalAmount={finalAmount}
              onCheckout={handleProceedToCheckout}
              checkoutDisabled={
                validating || hasBlockingIssues || activePriceAckRequired
              }
              loading={validating}
            />
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={clearDialogOpen}
        onClose={() => setClearDialogOpen(false)}
        onConfirm={() => {
          clearCart()
          setClearDialogOpen(false)
          toast.success('Cart cleared')
        }}
        title="Clear Cart"
        message="Are you sure you want to remove all items from your cart?"
        confirmText="Clear Cart"
      />
    </div>
  )
}

export default Cart
