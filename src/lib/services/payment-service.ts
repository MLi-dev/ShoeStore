import type { PaymentResult, RefundResult, ChargeRequest, RefundRequest } from '@/types/payment'
import { ConfigStore } from '@/lib/store/config'
import { generateId } from '@/lib/utils/id'
import { observability } from '@/lib/observability/langfuse'

export const PaymentService = {
  async charge(req: ChargeRequest): Promise<PaymentResult> {
    const config = ConfigStore.get().payment
    const start = Date.now()

    const shouldFail =
      config.forceNextFail ||
      (config.targetMethods.includes(req.paymentMethod) && Math.random() < config.failureRate)

    if (config.forceNextFail) {
      ConfigStore.update({ payment: { ...config, forceNextFail: false } })
    }

    const durationMs = Date.now() - start + Math.floor(Math.random() * 200 + 50)

    if (shouldFail) {
      const result: PaymentResult = {
        success: false,
        code: `FAILED_TO_CHARGE_${req.paymentMethod.toUpperCase()}`,
        message: `Payment charge failed in mock payment provider`,
        retryable: true,
      }
      observability.logMockEvent('payment.charge.failed', { ...req, durationMs, ...result })
      return result
    }

    const result: PaymentResult = {
      success: true,
      transactionId: generateId('txn'),
    }
    observability.logMockEvent('payment.charge.success', { ...req, durationMs, ...result })
    return result
  },

  async refund(req: RefundRequest): Promise<RefundResult> {
    const config = ConfigStore.get().payment
    const start = Date.now()

    const shouldFail =
      config.forceNextFail ||
      (config.targetMethods.includes(req.paymentMethod) && Math.random() < config.failureRate * 2)

    const durationMs = Date.now() - start + Math.floor(Math.random() * 150 + 50)

    if (shouldFail) {
      const result: RefundResult = {
        success: false,
        code: `FAILED_TO_REFUND_${req.paymentMethod.toUpperCase()}`,
        message: `Refund failed in mock payment provider`,
        retryable: true,
      }
      observability.logMockEvent('payment.refund.failed', { ...req, durationMs, ...result })
      return result
    }

    const result: RefundResult = {
      success: true,
      refundId: generateId('ref'),
    }
    observability.logMockEvent('payment.refund.success', { ...req, durationMs, ...result })
    return result
  },
}
