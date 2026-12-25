import WebhookEvent from '../models/WebhookEvent.js'
import Payment from '../models/Payment.js'
import Order from '../models/Order.js'
import {
  finalizeCapturedPaymentAndOrder,
  applyRefundStatusUpdate
} from './paymentService.js'
import {
  emitOrderCreated,
  emitOrderCancelled,
  emitPaymentUpdated
} from '../sockets/socketEvents.js'

const SUPPORTED_EVENTS = new Set([
  'payment.captured',
  'payment.failed',
  'order.paid',
  'refund.created',
  'refund.processed',
  'refund.failed'
])

const emitAfterFinalization = async (result) => {
  if (!result || result.alreadyConfirmed) return
  const populated = await Order.findById(result.order._id)
    .populate('studentId', 'name email')
    .populate('paymentId')
    .lean()

  if (result.needsRefund) {
    emitOrderCancelled(populated || result.order, result.payment)
  } else {
    emitOrderCreated(populated || result.order)
  }

  if (result.payment) {
    emitPaymentUpdated(result.payment)
  }
}

export const processRazorpayWebhookEvent = async ({
  eventId,
  eventType,
  payload
}) => {
  if (!SUPPORTED_EVENTS.has(eventType)) {
    return { status: 'ignored', reason: 'Unsupported event type' }
  }

  // Persist event durably first (unique eventId prevents duplicates)
  let webhookDoc
  try {
    webhookDoc = await WebhookEvent.create({
      eventId,
      eventType,
      provider: 'razorpay',
      status: 'received',
      receivedAt: new Date()
    })
  } catch (error) {
    if (error.code === 11000) {
      const existing = await WebhookEvent.findOne({ eventId }).lean()
      if (existing && (existing.status === 'processed' || existing.status === 'ignored')) {
        return { status: 'duplicate', eventId }
      }
      if (existing && existing.status === 'processing') {
        return { status: 'processing', eventId }
      }
      webhookDoc = await WebhookEvent.findOne({ eventId })
    } else {
      throw error
    }
  }

  webhookDoc.status = 'processing'
  webhookDoc.attempts = (webhookDoc.attempts || 0) + 1
  await webhookDoc.save()

  try {
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload?.payment?.entity
      const orderEntity = payload?.order?.entity
      const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id
      const razorpayPaymentId = paymentEntity?.id || null

      if (!razorpayOrderId) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored', reason: 'Missing Razorpay order ID' }
      }

      const storedPayment = await Payment.findOne({
        provider: 'razorpay',
        providerOrderId: razorpayOrderId
      })

      // Ignore webhook events belonging to other apps on the same Razorpay account
      if (!storedPayment) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored', reason: 'Unknown order ID' }
      }

      webhookDoc.paymentId = storedPayment._id
      webhookDoc.orderId = storedPayment.orderId

      if (
        paymentEntity &&
        (Number(paymentEntity.amount) !== Number(storedPayment.amountPaise) ||
          String(paymentEntity.currency || '').toUpperCase() !== 'INR')
      ) {
        throw new Error('Amount or currency mismatch on webhook payload')
      }

      const paidAt = paymentEntity?.created_at
        ? new Date(paymentEntity.created_at * 1000)
        : new Date()

      const result = await finalizeCapturedPaymentAndOrder({
        orderId: storedPayment.orderId,
        paymentId: storedPayment._id,
        studentId: storedPayment.studentId,
        providerPaymentId: razorpayPaymentId || storedPayment.providerPaymentId,
        amountPaise: paymentEntity?.amount ?? storedPayment.amountPaise,
        currency: paymentEntity?.currency || 'INR',
        paidAt,
        confirmationReason: `Razorpay webhook (${eventType}) confirmed`
      })

      await emitAfterFinalization(result)
    } else if (eventType === 'payment.failed') {
      const paymentEntity = payload?.payment?.entity
      const razorpayOrderId = paymentEntity?.order_id
      if (!razorpayOrderId) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored' }
      }

      const storedPayment = await Payment.findOne({
        provider: 'razorpay',
        providerOrderId: razorpayOrderId
      })

      if (!storedPayment) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored' }
      }

      webhookDoc.paymentId = storedPayment._id
      webhookDoc.orderId = storedPayment.orderId

      // Never overwrite an already captured/successful payment
      if (storedPayment.status !== 'successful') {
        storedPayment.status = 'failed'
        storedPayment.captureStatus = 'failed'
        storedPayment.providerPaymentId =
          storedPayment.providerPaymentId || paymentEntity?.id || null
        storedPayment.failureReason = String(
          paymentEntity?.error_description || 'Payment failed'
        ).slice(0, 300)
        await storedPayment.save()
        emitPaymentUpdated(storedPayment.toObject())
      }
    } else if (
      eventType === 'refund.created' ||
      eventType === 'refund.processed' ||
      eventType === 'refund.failed'
    ) {
      const refundEntity = payload?.refund?.entity
      const razorpayPaymentId = refundEntity?.payment_id

      if (!razorpayPaymentId || !refundEntity?.id) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored' }
      }

      const storedPayment = await Payment.findOne({
        provider: 'razorpay',
        providerPaymentId: razorpayPaymentId
      })

      if (!storedPayment) {
        webhookDoc.status = 'ignored'
        webhookDoc.processedAt = new Date()
        await webhookDoc.save()
        return { status: 'ignored' }
      }

      webhookDoc.paymentId = storedPayment._id
      webhookDoc.orderId = storedPayment.orderId

      const nextRefundStatus =
        eventType === 'refund.processed'
          ? 'processed'
          : eventType === 'refund.failed'
          ? 'failed'
          : 'processing'

      const updatedPayment = await applyRefundStatusUpdate({
        paymentId: storedPayment._id,
        refundStatus: nextRefundStatus,
        refundReference: refundEntity.id,
        refundAmountPaise: refundEntity.amount,
        refundedAt:
          nextRefundStatus === 'processed'
            ? new Date((refundEntity.created_at || Date.now() / 1000) * 1000)
            : null,
        refundError:
          nextRefundStatus === 'failed'
            ? 'Razorpay reported refund failure'
            : null
      })

      if (updatedPayment) {
        emitPaymentUpdated(updatedPayment)
      }
    }

    webhookDoc.status = 'processed'
    webhookDoc.processedAt = new Date()
    webhookDoc.lastError = null
    await webhookDoc.save()

    return { status: 'processed', eventId }
  } catch (error) {
    webhookDoc.status = 'failed'
    webhookDoc.lastError = String(error.message || 'Processing error').slice(0, 500)
    await webhookDoc.save()
    throw error
  }
}
