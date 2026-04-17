import type { CartItem } from '@/types/cart'
import { ConfigStore } from '@/lib/store/config'
import { ProductStore } from '@/lib/store/products'
import { generateId } from '@/lib/utils/id'
import { observability } from '@/lib/observability/langfuse'

interface WarehouseResult {
  success: boolean
  reservationId?: string
  code?: string
  message?: string
  retryable?: boolean
}

export const WarehouseService = {
  async reserve(orderId: string, items: CartItem[]): Promise<WarehouseResult> {
    const config = ConfigStore.get().warehouse
    const start = Date.now()

    const shouldFail =
      config.forceNextFail || Math.random() < config.outOfStockRate

    if (config.forceNextFail) {
      ConfigStore.update({ warehouse: { ...config, forceNextFail: false } })
    }

    const durationMs = Date.now() - start + Math.floor(Math.random() * 300 + 100)

    if (shouldFail) {
      const result: WarehouseResult = {
        success: false,
        code: 'OUT_OF_STOCK',
        message: 'One or more items are out of stock',
        retryable: false,
      }
      observability.logMockEvent('warehouse.reserve.failed', { orderId, durationMs, ...result })
      return result
    }

    for (const item of items) {
      ProductStore.decrementInventory(item.productId, item.size, item.quantity)
    }

    const result: WarehouseResult = {
      success: true,
      reservationId: generateId('res'),
    }
    observability.logMockEvent('warehouse.reserve.success', { orderId, durationMs, ...result })
    return result
  },

  async cancelOrder(orderId: string): Promise<WarehouseResult> {
    const config = ConfigStore.get().warehouse
    const durationMs = Math.floor(Math.random() * 200 + 50)

    const shouldFail = Math.random() < config.failedToCancelRate

    if (shouldFail) {
      const result: WarehouseResult = {
        success: false,
        code: 'FAILED_TO_CANCEL_ORDER',
        message: 'Warehouse failed to cancel order reservation',
        retryable: true,
      }
      observability.logMockEvent('warehouse.cancel.failed', { orderId, durationMs, ...result })
      return result
    }

    const result: WarehouseResult = { success: true }
    observability.logMockEvent('warehouse.cancel.success', { orderId, durationMs })
    return result
  },

  async shipOrder(orderId: string): Promise<WarehouseResult> {
    const durationMs = Math.floor(Math.random() * 400 + 100)
    observability.logMockEvent('warehouse.ship.success', { orderId, durationMs })
    return { success: true, reservationId: generateId('ship') }
  },
}
