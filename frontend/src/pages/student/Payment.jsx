import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  CreditCard,
  RefreshCw
} from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorState from '../../components/common/ErrorState'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { getOrderById } from '../../services/orderService'
import {
  getPaymentConfig,
  createPayment,
  verifyRazorpayPayment,
  reconcilePayment,
  confirmMockPayment,
  failMockPayment
} from '../../services/paymentService'
import { loadRazorpayScript } from '../../utils/loadRazorpay'
import { formatCurrency } from '../../utils/formatters'

function Payment() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { clearCart } = useCart()

  const initialOrder = location.state?.order || null
  const initialPayment = location.state?.payment || null
  const initialCheckout = location.state?.checkout || null
  const initialProvider = location.state?.provider || null

  const [order, setOrder] = useState(initialOrder)
  const [payment, setPayment] = useState(initialPayment)
  const [checkoutConfig, setCheckoutConfig] = useState(initialCheckout)
  const [provider, setProvider] = useState(initialProvider)
  const [loading, setLoading] = useState(!initialOrder || !initialProvider)
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [reconciling, setReconciling] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [failedMessage, setFailedMessage] = useState('')

  useEffect(() => {
    let active = true

    const init = async () => {
      try {
        let currentProvider = provider
        if (!currentProvider) {
          const cfgRes = await getPaymentConfig()
          currentProvider = cfgRes.data?.provider || 'mock'
          if (active) setProvider(currentProvider)
        }

        if (!order) {
          const storedOrderId = sessionStorage.getItem('pending_order_id')
          if (!storedOrderId) {
            navigate('/student/cart', { replace: true })
            return
          }

          const res = await getOrderById(storedOrderId)
          if (!active) return
          const fetched = res.data
          if (fetched.status !== 'pending_payment') {
            sessionStorage.removeItem('pending_order_id')
            navigate('/student/orders', { replace: true })
            return
          }
          setOrder(fetched)
          setPayment(
            typeof fetched.paymentId === 'object' ? fetched.paymentId : null
          )
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Unable to load payment session'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    if (!order || !provider) {
      init()
    }

    return () => {
      active = false
    }
  }, [order, provider, navigate])

  const totalItemsCount =
    order?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0

  const handleOrderConfirmed = () => {
    sessionStorage.removeItem('pending_order_id')
    clearCart()
    toast.success('Payment successful! Order placed.')
    navigate('/student/orders', { replace: true })
  }

  const handleCheckStatus = async (silent = false) => {
    if (!order || reconciling) return
    setReconciling(true)
    setFailedMessage('')

    try {
      const res = await reconcilePayment(order._id)
      const data = res.data || {}

      if (data.status === 'placed' || data.alreadyConfirmed) {
        handleOrderConfirmed()
        return
      }

      if (data.needsRefund) {
        sessionStorage.removeItem('pending_order_id')
        clearCart()
        toast.error(
          data.reconciliationMessage ||
            'Payment was captured, but order could not be fulfilled and is flagged for refund.'
        )
        navigate('/student/orders', { replace: true })
        return
      }

      if (data.pendingCapture) {
        setStatusMessage(
          'Your payment is authorized and awaiting capture confirmation. Please check again shortly.'
        )
        if (!silent) toast('Payment is awaiting capture confirmation.')
        return
      }

      setStatusMessage(
        data.message || 'Payment not yet confirmed. You may safely retry payment.'
      )
      if (!silent) toast(data.message || 'No captured payment found yet.')
    } catch (err) {
      if (!silent) {
        toast.error(
          err.response?.data?.message || 'Unable to check payment status'
        )
      }
    } finally {
      setReconciling(false)
    }
  }

  const handleRazorpayPayNow = async () => {
    if (!order || processing || verifying) return
    setProcessing(true)
    setFailedMessage('')
    setStatusMessage('')

    try {
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded || !window.Razorpay) {
        toast.error(
          'Unable to load Razorpay Checkout. Please check your internet connection and retry.'
        )
        return
      }

      let config = checkoutConfig
      if (!config || !config.order_id || !config.key) {
        const paymentRes = await createPayment(order._id)
        setPayment(paymentRes.data?.payment || null)
        config = paymentRes.data?.checkout
        setCheckoutConfig(config)
      }

      if (!config || !config.order_id || !config.key) {
        toast.error('Unable to initialize Razorpay payment order.')
        return
      }

      const options = {
        key: config.key,
        amount: config.amount,
        currency: config.currency || 'INR',
        name: config.name || 'College Canteen',
        description: config.description || 'Canteen Food Order',
        order_id: config.order_id,
        prefill: {
          name: config.prefill?.name || user?.name || '',
          email: config.prefill?.email || user?.email || ''
        },
        theme: {
          color: '#D32F2F'
        },
        handler: async (response) => {
          setVerifying(true)
          setFailedMessage('')
          setStatusMessage('Verifying payment with server...')
          try {
            const verifyRes = await verifyRazorpayPayment({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            })

            if (verifyRes.data?.pendingCapture) {
              setStatusMessage(
                verifyRes.message ||
                  'Payment is authorized and awaiting capture confirmation.'
              )
              toast('Payment is authorized and awaiting capture.')
              return
            }

            handleOrderConfirmed()
          } catch (err) {
            const errData = err.response?.data?.data
            if (errData?.needsRefund) {
              sessionStorage.removeItem('pending_order_id')
              clearCart()
              toast.error(
                err.response?.data?.message ||
                  'Payment captured, but order could not be fulfilled and is flagged for refund.'
              )
              navigate('/student/orders', { replace: true })
              return
            }

            setStatusMessage('')
            setFailedMessage(
              err.response?.data?.message ||
                'Payment verification failed temporarily. Please click "Check Payment Status" before retrying.'
            )
            toast.error(
              err.response?.data?.message || 'Unable to verify payment'
            )
          } finally {
            setVerifying(false)
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false)
            setStatusMessage(
              'Checkout was closed. Click "Check Payment Status" to confirm before retrying.'
            )
          }
        }
      }

      const razorpayInstance = new window.Razorpay(options)
      razorpayInstance.on('payment.failed', (failureRes) => {
        const desc =
          failureRes?.error?.description ||
          'Payment failed. Please try again.'
        setFailedMessage(desc)
        toast.error(desc)
      })
      razorpayInstance.open()
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to open Razorpay Checkout'
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleSimulateSuccess = async () => {
    if (!order || processing) return
    setProcessing(true)
    setFailedMessage('')

    try {
      await confirmMockPayment(order._id, payment?._id || null)
      handleOrderConfirmed()
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Payment confirmation failed'
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleSimulateFailure = async () => {
    if (!order || processing) return
    setProcessing(true)
    try {
      await failMockPayment(order._id, payment?._id || null)
      setFailedMessage(
        'Payment failed. Your cart has been preserved — you can retry payment or return to cart.'
      )
      toast.error('Payment failed. Please try again.')
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Unable to simulate payment failure'
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleCancelPayment = () => {
    sessionStorage.removeItem('pending_order_id')
    navigate('/student/cart')
  }

  if (loading) {
    return <LoadingSpinner size="lg" label="Loading payment session..." />
  }

  if (error || !order) {
    return (
      <ErrorState
        message={error || 'Invalid payment session'}
        onRetry={() => navigate('/student/cart')}
      />
    )
  }

  const isRazorpay = provider === 'razorpay'

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageHeader
        title={isRazorpay ? 'Complete Payment' : 'Development Payment'}
        description={
          isRazorpay
            ? 'Pay securely using Razorpay Standard Checkout (Test Mode).'
            : 'Complete your order using the development-mode mock payment gateway.'
        }
      />

      {/* Mode Notice */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
        <div className="text-sm text-amber-950">
          <p className="font-semibold">
            {isRazorpay
              ? 'Razorpay Test Mode'
              : 'Development Payment Mode'}
          </p>
          <p className="text-xs text-amber-800 mt-0.5">
            {isRazorpay
              ? 'No real money is being charged. Payments are processed in Razorpay Test Mode through Razorpay hosted Checkout.'
              : 'No real money is being charged. Use the buttons below to simulate a successful or failed payment transaction.'}
          </p>
        </div>
      </div>

      {verifying && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900 flex items-center gap-3">
          <LoadingSpinner size="sm" />
          <span>Verifying payment with the server. Please do not close this page...</span>
        </div>
      )}

      {statusMessage && !verifying && (
        <div className="p-4 rounded-xl bg-slate-50 border border-[#E5E7EB] text-sm text-[#475569]">
          {statusMessage}
        </div>
      )}

      {failedMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-[#DC2626]">
          {failedMessage}
        </div>
      )}

      {/* Order & Payment Summary */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <div>
            <p className="text-xs text-[#64748B]">Order Reference</p>
            <p className="font-semibold text-[#1F2937]">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#64748B]">Student</p>
            <p className="font-medium text-[#1F2937]">{user?.name}</p>
          </div>
        </div>

        {/* Items Preview */}
        {Array.isArray(order.items) && order.items.length > 0 && (
          <div className="space-y-1.5 pb-3 border-b border-[#F1F5F9]">
            {order.items.map((item, idx) => (
              <div
                key={`${item.menuItemId}-${idx}`}
                className="flex justify-between text-xs text-[#475569]"
              >
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium text-[#1F2937]">
                  {formatCurrency(item.itemTotal)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[#64748B]">
            <span>Number of Items</span>
            <span className="font-medium text-[#1F2937]">
              {totalItemsCount}
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-[#F1F5F9]">
            <span className="font-semibold text-[#1F2937]">
              Total Payable Amount
            </span>
            <span className="text-xl font-bold text-[#D32F2F]">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        {isRazorpay ? (
          <div className="pt-3 space-y-2.5">
            <Button
              className="w-full"
              loading={processing || verifying}
              disabled={reconciling}
              onClick={handleRazorpayPayNow}
            >
              <CreditCard className="w-4 h-4" />
              {verifying ? 'Verifying Payment...' : 'Pay Now'}
            </Button>

            <Button
              variant="secondary"
              className="w-full"
              loading={reconciling}
              disabled={processing || verifying}
              onClick={() => handleCheckStatus(false)}
            >
              <RefreshCw className="w-4 h-4" />
              Check Payment Status
            </Button>

            <Button
              variant="ghost"
              className="w-full"
              disabled={processing || verifying || reconciling}
              onClick={() => navigate('/student/checkout')}
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Checkout
            </Button>

            <p className="text-[11px] text-[#64748B] flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
              Secured by Razorpay Hosted Checkout. We never store card or UPI credentials.
            </p>
          </div>
        ) : (
          <div className="pt-3 space-y-2.5">
            <Button
              className="w-full"
              loading={processing}
              onClick={handleSimulateSuccess}
            >
              <CheckCircle2 className="w-4 h-4" />
              Simulate Successful Payment
            </Button>

            <Button
              variant="secondary"
              className="w-full text-[#DC2626] border-red-200 hover:bg-red-50"
              disabled={processing}
              onClick={handleSimulateFailure}
            >
              <XCircle className="w-4 h-4" />
              Simulate Failed Payment
            </Button>

            <Button
              variant="ghost"
              className="w-full"
              disabled={processing}
              onClick={handleCancelPayment}
            >
              <ArrowLeft className="w-4 h-4" />
              Cancel Payment &amp; Return to Cart
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Payment
