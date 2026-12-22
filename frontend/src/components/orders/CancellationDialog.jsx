import { useState } from 'react'
import Modal from '../common/Modal'
import Select from '../common/Select'
import Textarea from '../common/Textarea'
import Button from '../common/Button'
import { formatCurrency, formatTokenNumber } from '../../utils/formatters'

const PRESET_REASONS = [
  'Item unavailable',
  'Kitchen unable to fulfill order',
  'Student requested cancellation',
  'Operational issue',
  'Other'
]

function CancellationForm({ order, onClose, onConfirm, submitting, setSubmitting }) {
  const [selectedReason, setSelectedReason] = useState(PRESET_REASONS[0])
  const [customReason, setCustomReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    const finalReason =
      selectedReason === 'Other' ? customReason.trim() : selectedReason

    if (!finalReason || finalReason.length < 3) {
      setError('Please provide a cancellation reason (at least 3 characters).')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await onConfirm(order._id, finalReason)
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-sm space-y-1">
        <div className="flex justify-between">
          <span className="text-[#64748B]">Order Number:</span>
          <span className="font-semibold text-[#1F2937]">
            {order.orderNumber}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">Pickup Token:</span>
          <span className="font-semibold text-[#D32F2F]">
            {formatTokenNumber(order.tokenNumber)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#64748B]">Order Amount:</span>
          <span className="font-semibold text-[#1F2937]">
            {formatCurrency(order.totalAmount)}
          </span>
        </div>
      </div>

      <Select
        label="Cancellation Reason"
        value={selectedReason}
        onChange={(e) => {
          setSelectedReason(e.target.value)
          setError('')
        }}
        options={PRESET_REASONS.map((r) => ({ value: r, label: r }))}
        required
      />

      {selectedReason === 'Other' && (
        <Textarea
          label="Custom Reason"
          value={customReason}
          onChange={(e) => {
            setCustomReason(e.target.value)
            setError('')
          }}
          placeholder="Describe why this order is being cancelled..."
          rows={3}
          error={error}
          required
        />
      )}

      {selectedReason !== 'Other' && error && (
        <p className="text-xs text-[#DC2626]">{error}</p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Keep Order
        </Button>
        <Button type="submit" variant="danger" loading={submitting}>
          Confirm Cancellation
        </Button>
      </div>
    </form>
  )
}

function CancellationDialog({ isOpen, onClose, order, onConfirm }) {
  const [submitting, setSubmitting] = useState(false)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cancel Order"
      subtitle="Cancelling a paid order will automatically trigger a development-mode mock refund."
      size="sm"
      closeDisabled={submitting}
    >
      {isOpen && order && (
        <CancellationForm
          key={order._id}
          order={order}
          onClose={onClose}
          onConfirm={onConfirm}
          submitting={submitting}
          setSubmitting={setSubmitting}
        />
      )}
    </Modal>
  )
}

export default CancellationDialog
