import { expect, test } from '@playwright/test'

const loginHeading = 'Вход в дневник'
const sendLink = 'Получить ссылку'

test('published diary loads and sends the exact return URL in the email request', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: loginHeading })).toBeVisible()
  await expect(page.getByAltText('Центр современного искусства Винзавод')).toHaveJSProperty('complete', true)
  const logo = page.getByAltText('Центр современного искусства Винзавод')
  expect(await logo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0)

  const email = page.getByLabel('Электронная почта')
  await page.getByRole('button', { name: sendLink }).click()
  expect(await email.evaluate(input => input.validity.valueMissing)).toBe(true)

  const returnUrl = new URL(page.url())
  returnUrl.search = ''
  returnUrl.hash = ''
  let request
  await page.route(/\/auth\/v1\/otp(?:\?|$)/, async route => {
    request = {
      address: route.request().postDataJSON().email,
      redirect: new URL(route.request().url()).searchParams.get('redirect_to'),
    }
    await route.fulfill({ json: {} })
  })
  await email.fill('diary-smoke@example.com')
  await page.getByRole('button', { name: sendLink }).click()
  await expect(page.getByRole('heading', { name: 'Проверьте почту' })).toBeVisible()
  expect(request).toEqual({ address: 'diary-smoke@example.com', redirect: returnUrl.href })
})

test('an expired email link leads back to the public request form', async ({ page }) => {
  await page.goto('./?error=access_denied&error_code=otp_expired')
  await expect(page.getByRole('alert')).toContainText('Ссылка недействительна или устарела')
  await expect(page.getByRole('heading', { name: loginHeading })).toBeVisible()
  await expect(page.getByRole('button', { name: sendLink })).toBeEnabled()
})
