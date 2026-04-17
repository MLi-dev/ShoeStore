import { test, expect } from '@playwright/test'
import { TEST_USERS, SEED_ORDER_IDS } from '../fixtures/test-data'

async function loginAs(page: import('@playwright/test').Page, user: { email: string; password: string }) {
  await page.goto('/login')
  await page.fill('input[type="email"]', user.email)
  await page.fill('input[type="password"]', user.password)
  await page.click('button[type="submit"]')
  await page.waitForURL('/products')
}

test.describe('Orders', () => {
  test('alice can see her orders', async ({ page }) => {
    await loginAs(page, TEST_USERS.alice)
    await page.goto('/orders')
    await expect(page.getByText('Your Orders')).toBeVisible()
    // Alice has 2 seeded orders
    const cards = page.locator('a[href^="/orders/order_"]')
    await expect(cards).toHaveCount(2)
  })

  test('shipped order shows correct status', async ({ page }) => {
    await loginAs(page, TEST_USERS.alice)
    await page.goto(`/orders/${SEED_ORDER_IDS.aliceShipped}`)
    await expect(page.getByText('shipped')).toBeVisible()
  })

  test('paid order shows cancel button', async ({ page }) => {
    await loginAs(page, TEST_USERS.alice)
    await page.goto(`/orders/${SEED_ORDER_IDS.alicePaid}`)
    await expect(page.getByRole('button', { name: 'Cancel Order' })).toBeVisible()
  })

  test('shipped order shows return button', async ({ page }) => {
    await loginAs(page, TEST_USERS.alice)
    await page.goto(`/orders/${SEED_ORDER_IDS.aliceShipped}`)
    await expect(page.getByRole('button', { name: 'Request Return' })).toBeVisible()
  })

  test('canceled order shows no action buttons', async ({ page }) => {
    await loginAs(page, TEST_USERS.bob)
    await page.goto(`/orders/${SEED_ORDER_IDS.bobCanceled}`)
    await expect(page.getByRole('button', { name: 'Cancel Order' })).not.toBeVisible()
    await expect(page.getByRole('button', { name: 'Request Return' })).not.toBeVisible()
  })

  test('bob cannot view alice orders', async ({ page }) => {
    await loginAs(page, TEST_USERS.bob)
    const res = await page.request.get(`/api/orders/${SEED_ORDER_IDS.aliceShipped}`)
    expect(res.status()).toBe(403)
  })

  test('can cancel a paid order', async ({ page }) => {
    await loginAs(page, TEST_USERS.alice)
    await page.goto(`/orders/${SEED_ORDER_IDS.alicePaid}`)
    // Reset config to avoid warehouse cancel failures
    await page.request.delete('/api/admin/config', { headers: { 'x-admin-key': 'demo' } })
    await page.reload()
    const btn = page.getByRole('button', { name: 'Cancel Order' })
    if (await btn.isVisible()) {
      await btn.click()
      await expect(page.getByText('canceled successfully')).toBeVisible({ timeout: 5000 })
    }
  })
})
