import { Download } from 'lucide-react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import TokenBadge from './TokenBadge'
import OrderStatusBadge from './OrderStatusBadge'
import PaymentStatusBadge from './PaymentStatusBadge'
import RefundStatusBadge from './RefundStatusBadge'
import OrderProgressTracker from './OrderProgressTracker'
import { formatCurrency, formatDateTime } from '../../utils/formatters'

function OrderDetailsModal({
  isOpen,
  onClose,
  order,
  onDownloadBill = null,
  downloadingBill = false
}) {
  if (!order) return null

  const payment =
    typeof order.paymentId === 'object' ? order.paymentId : null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Order ${order.orderNumber}`}
      subtitle={`Placed on ${formatDateTime(order.placedAt || order.createdAt)}`}
      size="lg"
    >
      <div className="space-y-5">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {order.tokenNumber && (
              <TokenBadge tokenNumber={order.tokenNumber} />
            )}
            <OrderStatusBadge status={order.status} />
            {payment && <PaymentStatusBadge status={payment.status} />}
            {payment && <RefundStatusBadge status={payment.refundStatus} />}
          </div>

          {order.status === 'completed' && onDownloadBill && (
            <Button
              size="sm"
              loading={downloadingBill}
              onClick={() => onDownloadBill(order)}
            >
              <Download className="w-4 h-4" />
              Download Bill
            </Button>
          )}
        </div>

        {/* Progress Tracker */}
        <OrderProgressTracker status={order.status} />

        {/* Student & Payment Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Customer
            </p>
            <p className="font-medium text-[#1F2937]">
              {order.studentId?.name || 'Student'}
            </p>
            <p className="text-xs text-[#64748B]">
              {order.studentId?.email || ''}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Payment Details
            </p>
            <p className="font-medium text-[#1F2937]">
              {payment?.provider === 'mock'
                ? 'Mock Payment (Dev Mode)'
                : payment?.provider || 'N/A'}
            </p>
            {payment?.providerPaymentId && (
              <p className="text-xs text-[#64748B] truncate">
                Ref: {payment.providerPaymentId}
              </p>
            )}
            {payment?.refundReference && (
              <p className="text-xs text-[#16A34A] truncate">
                Refund Ref: {payment.refundReference}
                {payment.refundAmount > 0
                  ? ` (${formatCurrency(payment.refundAmount)})`
                  : ''}
              </p>
            )}
            {payment?.refundStatus === 'failed' && payment?.refundError && (
              <p className="text-xs text-[#DC2626] truncate">
                Refund Error: {payment.refundError}
              </p>
            )}
          </div>
        </div>

        {/* Special Instructions */}
        {order.instructions && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm">
            <p className="text-xs font-semibold uppercase text-amber-800">
              Special Instructions
            </p>
            <p className="text-amber-950 mt-1">{order.instructions}</p>
          </div>
        )}

        {/* Cancellation Details */}
        {order.status === 'cancelled' && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm">
            <p className="text-xs font-semibold uppercase text-[#DC2626]">
              Cancellation Reason
            </p>
            <p className="text-[#1F2937] mt-1">
              {order.cancellationReason || 'Cancelled'}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Cancelled at {formatDateTime(order.cancelledAt)}
            </p>
          </div>
        )}

        {/* Items */}
        <div className="border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#64748B]">
            Ordered Items
          </div>
          <div className="divide-y divide-[#E5E7EB]">
            {order.items.map((item, idx) => (
              <div
                key={`${item.menuItemId}-${idx}`}
                className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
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
          <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E5E7EB] flex justify-between items-center">
            <span className="text-sm font-semibold text-[#1F2937]">
              Total Paid
            </span>
            <span className="text-base font-bold text-[#D32F2F]">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        {/* Status History */}
        {Array.isArray(order.statusHistory) && order.statusHistory.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-[#64748B]">
              Status Timeline
            </p>
            <div className="space-y-1.5 text-xs text-[#475569]">
              {order.statusHistory.map((entry, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 py-1 border-b border-[#F1F5F9] last:border-0"
                >
                  <span>
                    <strong className="capitalize text-[#1F2937]">
                      {entry.newStatus.replace('_', ' ')}
                    </strong>
                    {entry.reason ? ` — ${entry.reason}` : ''}
                  </span>
                  <span className="text-[#64748B] shrink-0">
                    {formatDateTime(entry.updatedAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default OrderDetailsModal
