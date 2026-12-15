import { test, expect } from '@playwright/test'

const scenarios = [
  { id: 'anatomy', name: 'anatomy' },
  { id: 'monotonic-trap', name: 'monotonic-trap' },
  { id: 'low-cardinality', name: 'low-cardinality' },
  { id: 'whale-users', name: 'whale-users' },
  { id: 'right-key', name: 'right-key' },
  { id: 'zones', name: 'zones' },
  { id: 'scale-out', name: 'scale-out' },
  { id: 'fix-bad-key', name: 'fix-bad-key' },
  { id: 'write-vs-read', name: 'write-vs-read' },
  { id: 'shard-by-year', name: 'shard-by-year' },
]

test('sandbox mode renders without errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await page.waitForTimeout(2000)
  await page.screenshot({ path: 'screenshots/sandbox.png' })

  expect(errors).toEqual([])
  await expect(page.locator('text=SHARD LAB')).toBeVisible()
})

for (const scenario of scenarios) {
  test(`scenario: ${scenario.name}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/')
    await page.waitForTimeout(500)

    await page.selectOption('select', scenario.id)
    await page.waitForTimeout(2000)
    await page.screenshot({ path: `screenshots/${scenario.name}.png` })

    expect(errors).toEqual([])
  })
}

test('compare mode renders', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))

  await page.goto('/')
  await page.waitForTimeout(500)

  await page.click('button:has-text("compare")')
  await page.waitForTimeout(2000)
  await page.screenshot({ path: 'screenshots/compare-mode.png' })

  expect(errors).toEqual([])
})
