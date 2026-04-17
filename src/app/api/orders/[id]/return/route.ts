import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { OrderStore } from '@/lib/store/orders'
import { PaymentService } from '@/lib/services/payment-service'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { AppError, Errors } from '@/lib/utils/errors'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const { id } = await params
    const order = OrderStore.findById(id)
    if (!order) throw Errors.notFound('Order')
    if (order.userId !== user.id) throw Errors.forbidden()
    if (order.orderStatus !== 'shipped') {
      throw Errors.validation('Only shipped orders can be returned')
    }

    if (order.paymentStatus === 'paid' && order.transactionId) {
      const refund = await PaymentService.refund({
        orderId: id,
        transactionId: order.transactionId,
        paymentMethod: order.paymentMethod,
        amount: order.totalAmount,
      })
      if (!refund.success) {
        throw new AppError(
          refund.code ?? 'REFUND_FAILED',
          refund.message ?? 'Refund failed',
          402,
          refund.retryable ?? false,
        )
      }
    }

    const updated = OrderStore.update(id, { orderStatus: 'returned', paymentStatus: 'refunded' })
    return ok(updated)
  } catch (err) {
    return errorResponse(err)
  }
}
