import { test, expect } from '@playwright/test'

test.describe('Products', () => {
  test('shows product grid on /products', async ({ page }) => {
    await page.goto('/products')
    const cards = page.locator('a[href^="/products/prod_"]')
    await expect(cards).toHaveCount(15)
  })

  test('can search by name', async ({ page }) => {
    await page.goto('/products')
    await page.fill('input[placeholder*="Search"]', 'Ultraboost')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Ultraboost 22')).toBeVisible()
    const cards = page.locator('a[href^="/products/prod_"]')
    await expect(cards).toHaveCount(1)
  })

  test('can filter by category', async ({ page }) => {
    await page.goto('/products')
    await page.click('a[href*="category=running"]')
    const cards = page.locator('a[href^="/products/prod_"]')
    const count = await cards.count()
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(15)
  })

  test('can view product detail', async ({ page }) => {
    await page.goto('/products/prod_002')
    await expect(page.getByText('Ultraboost 22')).toBeVisible()
    await expect(page.getByText('$179.99')).toBeVisible()
    await expect(page.getByText('Adidas')).toBeVisible()
  })

  test('size buttons are visible on product detail', async ({ page }) => {
    await page.goto('/products/prod_002')
    await expect(page.getByRole('button', { name: '9' })).toBeVisible()
  })

  test('shows 404 message for unknown product', async ({ page }) => {
    await page.goto('/products/prod_unknown')
    await expect(page.getByText('Product not found')).toBeVisible()
  })
})
