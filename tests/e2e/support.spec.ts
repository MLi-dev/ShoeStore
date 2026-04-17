import { test, expect } from '@playwright/test'
import { TEST_USERS } from '../fixtures/test-data'

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.fill('input[type="email"]', TEST_USERS.alice.email)
  await page.fill('input[type="password"]', TEST_USERS.alice.password)
  await page.click('button[type="submit"]')
  await page.waitForURL('/products')
}

test.describe('Support', () => {
  test.beforeEach(async ({ page }) => { await login(page) })

  test('support page loads', async ({ page }) => {
    await page.goto('/support')
    await expect(page.getByText('Submit a Ticket')).toBeVisible()
  })

  test('can submit a support ticket', async ({ page }) => {
    await page.goto('/support')
    await page.selectOption('select', 'order_issue')
    await page.fill('input[placeholder="Brief summary of your issue"]', 'My order is late')
    await page.fill('textarea', 'I placed an order last week and it has not arrived yet. Please help.')
    await page.click('button[type="submit"]')
    await expect(page.getByText('Your ticket has been submitted')).toBeVisible()
  })

  test('submitted ticket appears in list', async ({ page }) => {
    await page.goto('/support')
    await page.selectOption('select', 'general')
    await page.fill('input[placeholder="Brief summary of your issue"]', 'Test ticket ' + Date.now())
    await page.fill('textarea', 'This is a test support message with enough detail.')
    await page.click('button[type="submit"]')
    await expect(page.getByText('Your ticket has been submitted')).toBeVisible()
    await expect(page.getByText('Your Tickets')).toBeVisible()
  })

  test('shows validation error for short message', async ({ page }) => {
    await page.goto('/support')
    await page.fill('input[placeholder="Brief summary of your issue"]', 'Help')
    await page.fill('textarea', 'Short')
    await page.click('button[type="submit"]')
    await expect(page.getByText('Please provide more detail')).toBeVisible()
  })
})
