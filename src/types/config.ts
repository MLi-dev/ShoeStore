import type { PaymentMethod } from './order'

export interface FailureConfig {
  payment: {
    failureRate: number
    targetMethods: PaymentMethod[]
    forceNextFail: boolean
  }
  warehouse: {
    outOfStockRate: number
    failedToCancelRate: number
    forceNextFail: boolean
  }
}

export const DEFAULT_FAILURE_CONFIG: FailureConfig = {
  payment: {
    failureRate: 0.03,
    targetMethods: ['credit_card'],
    forceNextFail: false,
  },
  warehouse: {
    outOfStockRate: 0.1,
    failedToCancelRate: 0.2,
    forceNextFail: false,
  },
}
