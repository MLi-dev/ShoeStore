import { test, expect } from '@playwright/test'
import { TEST_USERS } from '../fixtures/test-data'

test.describe('Authentication', () => {
  test('can sign up with new credentials', async ({ page }) => {
    const email = `test_${Date.now()}@example.com`
    await page.goto('/signup')
    await page.fill('input[placeholder="Your name"]', 'Test User')
    await page.fill('input[type="email"]', email)
    await page.fill('input[type="password"]', 'securePass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/products')
  })

  test('can log in with seed credentials', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[type="email"]', TEST_USERS.alice.email)
    await page.fill('input[type="password"]', TEST_USERS.alice.password)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/products')
    await expect(page.getByText('Alice')).toBeVisible()
  })

  test('shows error for wrong password', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[type="email"]', TEST_USERS.alice.email)
    await page.fill('input[type="password"]', 'wrongpassword')
    await page.click('button[type="submit"]')
    await expect(page.getByText('Invalid email or password')).toBeVisible()
  })

  test('can log out', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[type="email"]', TEST_USERS.alice.email)
    await page.fill('input[type="password"]', TEST_USERS.alice.password)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/products')
    await page.click('[title="Sign out"]')
    await expect(page).toHaveURL('/login')
  })

  test('redirects unauthenticated users from /cart to /login', async ({ page }) => {
    await page.goto('/cart')
    await expect(page).toHaveURL(/\/login/)
  })

  test('can request a password reset', async ({ page }) => {
    await page.goto('/reset-password')
    await page.fill('input[type="email"]', TEST_USERS.alice.email)
    await page.click('button[type="submit"]')
    await expect(page.getByText('Check your email')).toBeVisible()
  })
})
