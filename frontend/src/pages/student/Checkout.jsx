import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, CreditCard } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import Textarea from '../../components/common/Textarea'
import SkeletonLoader from '../../components/common/SkeletonLoader'
import ErrorState from '../../components/common/ErrorState'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { validateCart, createOrder } from '../../services/orderService'
import { createPayment } from '../../services/paymentService'
import { formatCurrency } from '../../utils/formatters'

function Checkout() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { items, syncPricesFromServer } = useCart()

  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [instructions, setInstructions] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2)}`
  )

  useEffect(() => {
    if (items.length === 0) {
      navigate('/student/cart', { replace: true })
      return
    }

    let active = true
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await validateCart(
          items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            unitPrice: i.unitPrice
          }))
        )
        if (!active) return
        const data = res.data
        if (data.hasBlockingIssues) {
          toast.error('Some items in your cart are unavailable')
          navigate('/student/cart', { replace: true })
          return
        }
        if (data.items) {
          syncPricesFromServer(data.items)
        }
        setSummary(data)
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to validate checkout order'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    run()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleProceedToPayment = async () => {
    if (!summary || summary.items.length === 0) return

    setSubmitting(true)
    try {
      const orderRes = await createOrder({
        items: summary.items.map((i) => ({
          menuItemId: i.menuItemId,
          quantity: i.quantity
        })),
        instructions: instructions.trim(),
        idempotencyKey
      })

      const order = orderRes.data
      const paymentRes = await createPayment(order._id)
      const payment = paymentRes.data?.payment
      const checkout = paymentRes.data?.checkout || null
      const provider = paymentRes.data?.provider || 'mock'

      sessionStorage.setItem('pending_order_id', order._id)

      navigate('/student/payment', {
        state: {
          order,
          payment,
          checkout,
          provider
        }
      })
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to proceed to payment'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Checkout"
        description="Confirm your order details and add any special instructions."
        actions={
          <Button
            variant="secondary"
            onClick={() => navigate('/student/cart')}
            disabled={submitting}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Cart
          </Button>
        }
      />

      {loading ? (
        <SkeletonLoader variant="table" count={4} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => navigate('/student/cart')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Details */}
            <section className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-3">
              <h2 className="text-base font-semibold text-[#1F2937]">
                Customer Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#64748B]">Student Name</p>
                  <p className="font-medium text-[#1F2937] mt-0.5">
                    {user?.name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">Email Address</p>
                  <p className="font-medium text-[#1F2937] mt-0.5">
                    {user?.email}
                  </p>
                </div>
              </div>
            </section>

            {/* Order Items */}
            <section className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#1F2937]">
                  Order Summary ({summary?.totalQuantity || 0} items)
                </h2>
              </div>
              <div className="divide-y divide-[#E5E7EB]">
                {(summary?.items || []).map((item) => (
                  <div
                    key={item.menuItemId}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1F2937]">{item.name}</p>
                      <p className="text-xs text-[#64748B]">
                        {formatCurrency(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-semibold text-[#1F2937]">
                      {formatCurrency(item.itemTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Special Instructions */}
            <section className="bg-white rounded-xl border border-[#E5E7EB] p-5">
              <Textarea
                label="Special Instructions (Optional)"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value.slice(0, 500))}
                placeholder="Any special instructions? Less spicy, no onions, extra chutney..."
                rows={3}
                hint={`${instructions.length}/500 characters`}
              />
            </section>
          </div>

          {/* Payment Summary */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4 shadow-2xs">
            <h2 className="text-base font-semibold text-[#1F2937]">
              Payment Summary
            </h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Item Subtotal</span>
                <span className="font-medium text-[#1F2937]">
                  {formatCurrency(summary?.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Additional Charges</span>
                <span className="font-medium text-[#16A34A]">₹0</span>
              </div>
              <div className="pt-2.5 border-t border-[#E5E7EB] flex justify-between items-center">
                <span className="font-semibold text-[#1F2937]">
                  Final Payable Amount
                </span>
                <span className="text-lg font-bold text-[#D32F2F]">
                  {formatCurrency(summary?.totalAmount)}
                </span>
              </div>
            </div>

            <Button
              className="w-full"
              loading={submitting}
              onClick={handleProceedToPayment}
            >
              <CreditCard className="w-4 h-4" />
              Proceed to Payment
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Checkout
