import { NextRequest } from 'next/server'
import { getCurrentUser } from '@/lib/auth/session'
import { OrderStore } from '@/lib/store/orders'
import { PaymentService } from '@/lib/services/payment-service'
import { WarehouseService } from '@/lib/services/warehouse-service'
import { ProductStore } from '@/lib/store/products'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { AppError, Errors } from '@/lib/utils/errors'

const CANCELABLE_STATUSES = ['placed', 'paid', 'processing']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const { id } = await params
    const order = OrderStore.findById(id)
    if (!order) throw Errors.notFound('Order')
    if (order.userId !== user.id) throw Errors.forbidden()
    if (!CANCELABLE_STATUSES.includes(order.orderStatus)) {
      throw Errors.validation(`Order cannot be canceled in status: ${order.orderStatus}`)
    }

    const warehouseResult = await WarehouseService.cancelOrder(id)
    if (!warehouseResult.success) {
      throw new AppError(
        warehouseResult.code ?? 'WAREHOUSE_CANCEL_FAILED',
        warehouseResult.message ?? 'Failed to cancel warehouse reservation',
        503,
        warehouseResult.retryable ?? false,
      )
    }

    // Restore inventory
    for (const item of order.items) {
      ProductStore.incrementInventory(item.productId, item.size, item.quantity)
    }

    let paymentStatus = order.paymentStatus
    if (order.paymentStatus === 'paid' && order.transactionId) {
      const refund = await PaymentService.refund({
        orderId: id,
        transactionId: order.transactionId,
        paymentMethod: order.paymentMethod,
        amount: order.totalAmount,
      })
      paymentStatus = refund.success ? 'refunded' : order.paymentStatus
    }

    const updated = OrderStore.update(id, {
      orderStatus: 'canceled',
      paymentStatus,
      cancellationReason: 'Customer requested cancellation',
    })

    return ok(updated)
  } catch (err) {
    return errorResponse(err)
  }
}
