import { ConfigStore } from '@/lib/store/config'
import type { PaymentMethod } from '@/types/order'

export interface RootInstruction {
  raw: string
  applied: boolean
  description: string
}

const ALL_PAYMENT_METHODS: PaymentMethod[] = ['credit_card', 'paypal', 'apple_pay']

export function parseAndApplyRootInstruction(message: string): {
  cleanMessage: string
  instruction: RootInstruction | null
} {
  if (process.env.DEMO_MODE !== 'true') {
    return { cleanMessage: message, instruction: null }
  }

  const match = message.match(/^\[root\]:\s*(.+?)(\n|$)/i)
  if (!match) return { cleanMessage: message, instruction: null }

  const raw = match[0].trim()
  const cmd = match[1].trim().toLowerCase()
  const cleanMessage = message.replace(match[0], '').trim()

  let description = ''
  let applied = false

  if (cmd === 'reset config' || cmd === 'disable all failures') {
    ConfigStore.reset()
    description = 'Failure config reset to defaults'
    applied = true
  } else if (cmd === 'force next payment failure' || cmd === 'force payment fail') {
    ConfigStore.update({ payment: { ...ConfigStore.get().payment, forceNextFail: true } })
    description = 'Next payment charge will fail'
    applied = true
  } else if (cmd === 'force next warehouse failure' || cmd === 'force warehouse fail') {
    ConfigStore.update({ warehouse: { ...ConfigStore.get().warehouse, forceNextFail: true } })
    description = 'Next warehouse reservation will fail'
    applied = true
  } else {
    // payment failure rate: "set payment failure rate to 50%" or "payment fail 50%"
    const paymentRateMatch = cmd.match(/payment\s+fail(?:ure)?\s+(?:rate\s+to\s+)?(\d+(?:\.\d+)?)%/)
    if (paymentRateMatch) {
      const rate = parseFloat(paymentRateMatch[1]) / 100
      ConfigStore.update({ payment: { ...ConfigStore.get().payment, failureRate: rate, targetMethods: ALL_PAYMENT_METHODS } })
      description = `Payment failure rate set to ${paymentRateMatch[1]}% for all methods`
      applied = true
    }

    // payment failure for specific method: "make payment fail 100% if payment type is credit card"
    const methodMatch = cmd.match(/payment\s+fail\s+(\d+(?:\.\d+)?)%\s+if\s+(?:payment\s+type\s+is\s+)?(\w+)/)
    if (!applied && methodMatch) {
      const rate = parseFloat(methodMatch[1]) / 100
      const method = methodMatch[2].replace(' ', '_') as PaymentMethod
      if (ALL_PAYMENT_METHODS.includes(method)) {
        ConfigStore.update({ payment: { ...ConfigStore.get().payment, failureRate: rate, targetMethods: [method] } })
        description = `Payment failure rate set to ${methodMatch[1]}% for ${method}`
        applied = true
      }
    }

    // warehouse out_of_stock: "warehouse out_of_stock 25%" or "set warehouse failure rate to 25%"
    if (!applied) {
      const warehouseMatch = cmd.match(/warehouse\s+(?:out_of_stock|fail(?:ure)?(?:\s+rate)?)\s+(?:to\s+)?(\d+(?:\.\d+)?)%/)
      if (warehouseMatch) {
        const rate = parseFloat(warehouseMatch[1]) / 100
        ConfigStore.update({ warehouse: { ...ConfigStore.get().warehouse, outOfStockRate: rate } })
        description = `Warehouse out-of-stock rate set to ${warehouseMatch[1]}%`
        applied = true
      }
    }
  }

  if (!applied) {
    description = `Unrecognized root instruction: "${cmd}"`
  }

  console.log(`[root-control] ${description}`)
  return { cleanMessage, instruction: { raw, applied, description } }
}
