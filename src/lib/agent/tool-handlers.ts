import { ProductStore } from '@/lib/store/products'
import { CartStore } from '@/lib/store/carts'
import { OrderStore } from '@/lib/store/orders'
import { SupportStore } from '@/lib/store/support-tickets'
import { generateId } from '@/lib/utils/id'
import type { User } from '@/types/user'

export type ToolInput = Record<string, unknown>
export type ToolResult = unknown

export async function executeToolCall(
  toolName: string,
  input: ToolInput,
  user: User,
): Promise<ToolResult> {
  switch (toolName) {
    case 'search_products': {
      const { query, category } = input as { query: string; category?: string }
      const results = ProductStore.search({ q: query, category })
      return results.map((p) => ({
        id: p.id,
        name: p.name,
        brand: p.brand,
        category: p.category,
        price: p.unitPrice,
        description: p.description,
        availableSizes: p.variants.filter((v) => v.stock > 0).map((v) => v.size),
      }))
    }

    case 'get_product': {
      const { product_id } = input as { product_id: string }
      const product = ProductStore.findById(product_id)
      if (!product) throw new Error(`Product ${product_id} not found`)
      return {
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.unitPrice,
        description: product.description,
        variants: product.variants,
        tags: product.tags,
      }
    }

    case 'get_cart': {
      const cart = CartStore.get(user.id)
      return {
        items: cart.items,
        itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: cart.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
      }
    }

    case 'add_to_cart': {
      const { product_id, size, quantity = 1 } = input as {
        product_id: string
        size: string
        quantity?: number
      }
      const product = ProductStore.findById(product_id)
      if (!product) throw new Error(`Product ${product_id} not found`)
      const variant = product.variants.find((v) => v.size === size)
      if (!variant) throw new Error(`Size ${size} is not available for ${product.name}`)
      if (variant.stock < (quantity as number))
        throw new Error(`Not enough stock for size ${size}`)
      const cart = CartStore.addItem(user.id, {
        productId: product.id,
        productName: product.name,
        size,
        quantity: quantity as number,
        unitPrice: product.unitPrice,
        imageUrl: product.imageUrl,
      })
      return {
        success: true,
        message: `Added ${product.name} (size ${size}) to cart`,
        itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0),
      }
    }

    case 'remove_from_cart': {
      const { item_id } = input as { item_id: string }
      const cart = CartStore.removeItem(user.id, item_id)
      if (!cart) throw new Error(`Cart item ${item_id} not found`)
      return { success: true, itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0) }
    }

    case 'get_orders': {
      const orders = OrderStore.listByUser(user.id)
      return orders.map((o) => ({
        id: o.id,
        orderStatus: o.orderStatus,
        paymentStatus: o.paymentStatus,
        totalAmount: o.totalAmount,
        itemCount: o.items.length,
        createdAt: o.createdAt,
      }))
    }

    case 'get_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      return order
    }

    case 'cancel_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      const cancelable = ['placed', 'paid', 'processing']
      if (!cancelable.includes(order.orderStatus))
        throw new Error(`Cannot cancel order with status: ${order.orderStatus}`)
      const updated = OrderStore.updateStatus(order_id, 'canceled')
      if (!updated) throw new Error('Failed to update order status')
      for (const item of order.items) {
        ProductStore.incrementInventory(item.productId, item.size, item.quantity)
      }
      return { success: true, order: updated }
    }

    case 'return_order': {
      const { order_id } = input as { order_id: string }
      const order = OrderStore.findById(order_id)
      if (!order) throw new Error(`Order ${order_id} not found`)
      if (order.userId !== user.id) throw new Error('Access denied')
      if (order.orderStatus !== 'shipped')
        throw new Error(`Only shipped orders can be returned (status: ${order.orderStatus})`)
      const updated = OrderStore.updateStatus(order_id, 'returned')
      if (!updated) throw new Error('Failed to update order status')
      return { success: true, order: updated }
    }

    case 'create_support_ticket': {
      const { subject, message } = input as { subject: string; message: string }
      const ticket = {
        id: generateId('ticket'),
        userId: user.id,
        category: 'general' as const,
        subject,
        message,
        status: 'open' as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      SupportStore.create(ticket)
      return { success: true, ticketId: ticket.id, subject: ticket.subject }
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`)
  }
}
