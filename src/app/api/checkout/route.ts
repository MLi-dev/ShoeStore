import { NextRequest } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth/session'
import { CartStore } from '@/lib/store/carts'
import { OrderStore } from '@/lib/store/orders'
import { PaymentService } from '@/lib/services/payment-service'
import { WarehouseService } from '@/lib/services/warehouse-service'
import { generateId } from '@/lib/utils/id'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { AppError, Errors } from '@/lib/utils/errors'
import type { Order, OrderItem } from '@/types/order'

const schema = z.object({
  paymentMethod: z.enum(['credit_card', 'paypal', 'apple_pay']),
})

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) throw Errors.unauthorized()

    const body = await req.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw Errors.validation(parsed.error.errors[0].message)

    const { paymentMethod } = parsed.data
    const cart = CartStore.get(user.id)
    if (cart.items.length === 0) throw Errors.validation('Cart is empty')

    const subtotal = cart.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
    const tax = Math.round(subtotal * 0.08 * 100) / 100
    const totalAmount = Math.round((subtotal + tax) * 100) / 100

    const orderId = generateId('order')

    const paymentResult = await PaymentService.charge({ orderId, paymentMethod, amount: totalAmount })
    if (!paymentResult.success) {
      throw new AppError(
        paymentResult.code ?? 'PAYMENT_FAILED',
        paymentResult.message ?? 'Payment failed',
        402,
        paymentResult.retryable ?? false,
      )
    }

    const warehouseResult = await WarehouseService.reserve(orderId, cart.items)
    if (!warehouseResult.success) {
      // Compensating refund
      await PaymentService.refund({
        orderId,
        transactionId: paymentResult.transactionId!,
        paymentMethod,
        amount: totalAmount,
      })
      throw new AppError(
        warehouseResult.code ?? 'WAREHOUSE_FAILED',
        warehouseResult.message ?? 'Inventory reservation failed',
        503,
        warehouseResult.retryable ?? false,
      )
    }

    const items: OrderItem[] = cart.items.map((i) => ({
      productId: i.productId,
      productName: i.productName,
      size: i.size,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    }))

    const order: Order = {
      id: orderId,
      userId: user.id,
      items,
      totalAmount,
      paymentMethod,
      paymentStatus: 'paid',
      orderStatus: 'paid',
      transactionId: paymentResult.transactionId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    OrderStore.create(order)
    CartStore.clear(user.id)

    return ok(order, 201)
  } catch (err) {
    return errorResponse(err)
  }
}
