import { test, expect } from '@playwright/test'
import { TEST_USERS } from '../fixtures/test-data'

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.fill('input[type="email"]', TEST_USERS.alice.email)
  await page.fill('input[type="password"]', TEST_USERS.alice.password)
  await page.click('button[type="submit"]')
  await page.waitForURL('/products')
}

async function addSocksToCart(page: import('@playwright/test').Page) {
  await page.goto('/products/prod_015')
  await page.click('button:has-text("M")')
  await page.click('button:has-text("Add to Cart")')
  await page.waitForTimeout(400)
}

test.describe('Checkout', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await addSocksToCart(page)
  })

  test('checkout page shows order summary', async ({ page }) => {
    await page.goto('/checkout')
    await expect(page.getByText('Performance Running Socks')).toBeVisible()
    await expect(page.getByText('Tax')).toBeVisible()
    await expect(page.getByText('Total')).toBeVisible()
  })

  test('can select payment method', async ({ page }) => {
    await page.goto('/checkout')
    await page.click('label:has-text("PayPal")')
    await expect(page.locator('input[value="paypal"]')).toBeChecked()
  })

  test('successful checkout with credit card', async ({ page }) => {
    // Disable failure injection for this test
    await page.request.delete('/api/admin/config', { headers: { 'x-admin-key': 'demo' } })

    await page.goto('/checkout')
    await page.click('label:has-text("Credit Card")')
    await page.click('button:has-text("Place Order")')
    await expect(page.getByText('Order Placed!')).toBeVisible({ timeout: 10000 })
  })

  test('can navigate to order detail after checkout', async ({ page }) => {
    await page.request.delete('/api/admin/config', { headers: { 'x-admin-key': 'demo' } })

    await page.goto('/checkout')
    await page.click('button:has-text("Place Order")')
    await expect(page.getByText('Order Placed!')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("View Order")')
    await expect(page.url()).toMatch(/\/orders\/order_/)
  })

  test('empty cart redirects on checkout page', async ({ page }) => {
    // clear cart
    const cart = await page.request.get('/api/cart')
    const data = await cart.json()
    for (const item of data?.data?.cart?.items ?? []) {
      await page.request.delete(`/api/cart/items/${item.id}`)
    }
    await page.goto('/checkout')
    await expect(page.getByText('Your cart is empty')).toBeVisible()
  })
})
