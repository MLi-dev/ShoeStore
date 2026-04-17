export interface CartItem {
  id: string
  productId: string
  productName: string
  size: string
  quantity: number
  unitPrice: number
  imageUrl: string
}

export interface Cart {
  userId: string
  items: CartItem[]
  updatedAt: string
}

export interface CartTotal {
  subtotal: number
  tax: number
  total: number
  itemCount: number
}
