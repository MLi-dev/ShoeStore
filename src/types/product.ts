export interface ProductVariant {
  size: string
  stock: number
}

export interface Product {
  id: string
  name: string
  brand: string
  category: 'running' | 'casual' | 'basketball' | 'hiking' | 'formal' | 'accessories'
  description: string
  unitPrice: number
  inventory: number
  imageUrl: string
  variants: ProductVariant[]
  tags: string[]
  sku: string
}
