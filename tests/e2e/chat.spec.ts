import { test, expect } from '@playwright/test'

test.describe('Chat — Sol assistant', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[name="email"]', 'alice@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/products')
    await page.goto('/chat')
  })

  test('shows Sol greeting when there are no messages', async ({ page }) => {
    await expect(page.getByText("I'm Sol")).toBeVisible()
  })

  test('shows API key banner when agent is not enabled', async ({ page }) => {
    const textarea = page.locator('textarea')
    const isDisabled = await textarea.isDisabled()
    if (!isDisabled) test.skip()
    await expect(page.getByText('ANTHROPIC_API_KEY')).toBeVisible()
  })

  test('sends a message and shows a tool-call pill before the response', async ({ page }) => {
    const textarea = page.locator('textarea')
    if (await textarea.isDisabled()) test.skip()

    await textarea.fill('What running shoes do you have?')
    await page.keyboard.press('Enter')

    await expect(page.getByText('What running shoes do you have?')).toBeVisible()

    // Tool pill must appear
    await expect(
      page.locator('.font-mono', { hasText: 'search_products' }),
    ).toBeVisible({ timeout: 15000 })

    // Wait for streaming to complete (pulse indicator gone)
    await expect(page.locator('.animate-pulse')).not.toBeVisible({ timeout: 20000 })
    // Then verify a non-empty assistant bubble exists
    const assistantBubbles = page.locator('.bg-white.border.border-gray-200')
    await expect(assistantBubbles.last()).not.toBeEmpty()
  })

  test('add to cart flow shows two tool pills', async ({ page }) => {
    const textarea = page.locator('textarea')
    if (await textarea.isDisabled()) test.skip()

    await textarea.fill('Add the Nike Air Zoom Pulse in size 10 to my cart')
    await page.keyboard.press('Enter')

    await expect(
      page.locator('.font-mono', { hasText: 'add_to_cart' }),
    ).toBeVisible({ timeout: 20000 })

    const assistantBubbles = page.locator('.bg-white.border.border-gray-200')
    await expect(assistantBubbles.last()).not.toBeEmpty({ timeout: 20000 })
  })
})
