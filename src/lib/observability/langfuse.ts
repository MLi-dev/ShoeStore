// Langfuse client with graceful degradation when keys are not configured
let langfuseClient: import('langfuse').Langfuse | null = null

async function getClient() {
  if (langfuseClient) return langfuseClient
  const key = process.env.LANGFUSE_PUBLIC_KEY
  const secret = process.env.LANGFUSE_SECRET_KEY
  if (!key || key.startsWith('pk-lf-placeholder') || !secret || secret.startsWith('sk-lf-placeholder')) {
    return null
  }
  try {
    const { Langfuse } = await import('langfuse')
    langfuseClient = new Langfuse({
      publicKey: key,
      secretKey: secret,
      baseUrl: process.env.LANGFUSE_BASE_URL ?? 'https://cloud.langfuse.com',
    })
    return langfuseClient
  } catch {
    return null
  }
}

export const observability = {
  logMockEvent: (event: string, data: Record<string, unknown>) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[mock:${event}]`, JSON.stringify(data))
    }
  },

  createTrace: async (name: string, meta: Record<string, unknown> = {}) => {
    const client = await getClient()
    if (!client) return null
    return client.trace({ name, ...meta })
  },

  async flush() {
    const client = await getClient()
    if (client) await client.flushAsync()
  },
}
