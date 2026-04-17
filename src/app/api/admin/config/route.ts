import { NextRequest } from 'next/server'
import { ConfigStore } from '@/lib/store/config'
import { ok, errorResponse } from '@/lib/utils/api-response'
import { Errors } from '@/lib/utils/errors'

function checkDemoMode(req: NextRequest) {
  if (process.env.DEMO_MODE !== 'true') throw Errors.forbidden()
  // Also require an x-admin-key header matching a simple env var for minimal protection
  const adminKey = req.headers.get('x-admin-key')
  if (adminKey !== (process.env.ADMIN_KEY ?? 'demo')) throw Errors.forbidden()
}

export async function GET(req: NextRequest) {
  try {
    checkDemoMode(req)
    return ok(ConfigStore.get())
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PUT(req: NextRequest) {
  try {
    checkDemoMode(req)
    const body = await req.json()
    const updated = ConfigStore.update(body)
    console.log('[admin:config] updated', JSON.stringify(updated))
    return ok(updated)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(req: NextRequest) {
  try {
    checkDemoMode(req)
    return ok(ConfigStore.reset())
  } catch (err) {
    return errorResponse(err)
  }
}
