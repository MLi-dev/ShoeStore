import { test, expect } from '@playwright/test'
import { TEST_USERS } from '../fixtures/test-data'

test.use({ storageState: undefined })

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.fill('input[type="email"]', TEST_USERS.alice.email)
  await page.fill('input[type="password"]', TEST_USERS.alice.password)
  await page.click('button[type="submit"]')
  await page.waitForURL('/products')
}

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => { await login(page) })

  test('can add an item to cart', async ({ page }) => {
    await page.goto('/products/prod_005')
    await page.click('button:has-text("8")')
    await page.click('button:has-text("Add to Cart")')
    await expect(page.getByText('Added to cart')).toBeVisible()
  })

  test('cart shows added items', async ({ page }) => {
    // Add item first
    await page.goto('/products/prod_015')
    await page.click('button:has-text("M")')
    await page.click('button:has-text("Add to Cart")')
    await page.waitForTimeout(500)

    await page.goto('/cart')
    await expect(page.getByText('Performance Running Socks')).toBeVisible()
  })

  test('can change quantity in cart', async ({ page }) => {
    await page.goto('/products/prod_015')
    await page.click('button:has-text("M")')
    await page.click('button:has-text("Add to Cart")')
    await page.waitForTimeout(500)

    await page.goto('/cart')
    // Click the + button for quantity
    await page.locator('.flex.items-center.border button').last().click()
    await expect(page.getByText('2')).toBeVisible()
  })

  test('can remove an item from cart', async ({ page }) => {
    await page.goto('/products/prod_015')
    await page.click('button:has-text("M")')
    await page.click('button:has-text("Add to Cart")')
    await page.waitForTimeout(500)

    await page.goto('/cart')
    await page.click('[title=""], button:has(svg.lucide-trash2)')
    await expect(page.getByText('Item removed')).toBeVisible()
  })

  test('shows empty state when cart is empty', async ({ page }) => {
    // Clear cart via API
    const cart = await page.request.get('/api/cart')
    const data = await cart.json()
    for (const item of data?.data?.cart?.items ?? []) {
      await page.request.delete(`/api/cart/items/${item.id}`)
    }
    await page.goto('/cart')
    await expect(page.getByText('Your cart is empty')).toBeVisible()
  })
})
