import { DEFAULT_FAILURE_CONFIG, type FailureConfig } from '@/types/config'

declare global {
  // eslint-disable-next-line no-var
  var __failureConfig: FailureConfig | undefined
}

function getStore(): FailureConfig {
  if (!globalThis.__failureConfig) {
    globalThis.__failureConfig = structuredClone(DEFAULT_FAILURE_CONFIG)
  }
  return globalThis.__failureConfig
}

export const ConfigStore = {
  get: (): FailureConfig => getStore(),
  update: (patch: Partial<FailureConfig>): FailureConfig => {
    const current = getStore()
    globalThis.__failureConfig = {
      payment: { ...current.payment, ...(patch.payment ?? {}) },
      warehouse: { ...current.warehouse, ...(patch.warehouse ?? {}) },
    }
    return globalThis.__failureConfig
  },
  reset: (): FailureConfig => {
    globalThis.__failureConfig = structuredClone(DEFAULT_FAILURE_CONFIG)
    return globalThis.__failureConfig
  },
}
