import type { PaymentMethod } from './order'

export interface PaymentResult {
  success: boolean
  transactionId?: string
  code?: string
  message?: string
  retryable?: boolean
}

export interface RefundResult {
  success: boolean
  refundId?: string
  code?: string
  message?: string
  retryable?: boolean
}

export interface ChargeRequest {
  orderId: string
  paymentMethod: PaymentMethod
  amount: number
}

export interface RefundRequest {
  orderId: string
  transactionId: string
  paymentMethod: PaymentMethod
  amount: number
}
