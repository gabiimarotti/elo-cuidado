import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Issuing a PIN changes the database. These tests must use the local stack.
test.skip(
  process.env.VITE_SUPABASE_URL !== 'http://127.0.0.1:54321',
  'A emissão real de acesso é testada somente na instância local.',
)
test.use({ serviceWorkers: 'block' })

test('ACS emite acesso, paciente consulta sua jornada e a gestora renova o PIN', async ({
  page,
  browser,
  context,
}, testInfo) => {
  const mobile = testInfo.project.name === 'mobile-webkit'
  const code = mobile ? 'PAC-010' : 'PAC-002'
  await page.route('**/rest/v1/rpc/gerar_acesso_paciente', (route) => {
    if (new URL(route.request().url()).origin !== 'http://127.0.0.1:54321')
      return route.abort()
    return route.continue()
  })
  await page.goto('/equipe')
  await page
    .getByRole('button', {
      name: mobile ? 'ACS · Microárea 02' : 'ACS · Microárea 01',
      exact: true,
    })
    .click()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  const card = page.getByRole('article').filter({ hasText: code })
  const access = card.getByRole('button', { name: 'Gerar acesso' })
  await expect(access).toBeVisible({ timeout: 15000 })
  await context.setOffline(true)
  await expect(access).toBeDisabled()
  await context.setOffline(false)
  await expect(access).toBeEnabled()
  await access.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Gerar PIN de acesso' }).click()
  await expect(dialog.getByLabel('PIN de acesso', { exact: true })).toHaveValue(
    /^\d{6}$/,
  )
  const pin = await dialog
    .getByLabel('PIN de acesso', { exact: true })
    .inputValue()
  const link = await dialog
    .getByRole('link', { name: 'Abrir jornada' })
    .getAttribute('href')
  expect(link).toContain(`/paciente?codigo=${code}`)
  expect(link).not.toContain(pin)
  await expect(
    dialog.getByRole('img', { name: 'QR Code de acesso à jornada' }),
  ).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .include('dialog')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map(({ id }) => id)).toEqual([])
  const copyCode = dialog.getByRole('button', {
    name: 'Copiar código da paciente',
    exact: true,
  })
  const copyPin = dialog.getByRole('button', {
    name: 'Copiar PIN de acesso',
    exact: true,
  })
  await expect(copyCode).toBeVisible()
  await expect(copyPin).toBeVisible()
  await expect(
    dialog.getByRole('button', { name: 'Copiar informações de acesso' }),
  ).toHaveCount(0)
  if (!mobile) {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await copyCode.click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(code)
    await copyPin.click()
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(pin)
  }

  const patient = await browser.newPage()
  try {
    await patient.goto(link!)
    await expect(patient.getByLabel('Código da paciente')).toHaveValue(code)
    await patient.getByLabel('PIN', { exact: true }).fill(pin)
    await patient.getByRole('button', { name: 'Ver minha jornada' }).click()
    await expect(
      patient.getByRole('heading', { name: 'Pré-natal' }),
    ).toBeVisible()
    await expect(patient.getByText(code, { exact: true })).toBeVisible()
    await expect(
      patient.getByText('0 de 7 consultas registradas'),
    ).toBeVisible()

    const manager = await browser.newPage({ serviceWorkers: 'block' })
    try {
      await manager.route('**/rest/v1/rpc/gerar_acesso_paciente', (route) => {
        if (new URL(route.request().url()).origin !== 'http://127.0.0.1:54321')
          return route.abort()
        return route.continue()
      })
      await manager.goto(new URL('/equipe', link!).href)
      await manager.getByRole('button', { name: 'Gestora UBS' }).click()
      await manager.getByRole('button', { name: 'Entrar', exact: true }).click()
      await manager
        .getByRole('article')
        .filter({ hasText: code })
        .getByRole('button', { name: 'Gerar acesso' })
        .click()
      const renewal = manager.getByRole('dialog')
      await renewal.getByRole('button', { name: 'Gerar PIN de acesso' }).click()
      await expect(
        renewal.getByLabel('PIN de acesso', { exact: true }),
      ).toHaveValue(/^\d{6}$/)
      const nextPin = await renewal
        .getByLabel('PIN de acesso', { exact: true })
        .inputValue()
      expect(nextPin).not.toBe(pin)
      await patient.getByRole('button', { name: 'Sair da jornada' }).click()
      await patient.getByLabel('Código da paciente').fill(code)
      await patient.getByLabel('PIN', { exact: true }).fill(pin)
      await patient.getByRole('button', { name: 'Ver minha jornada' }).click()
      await expect(patient.getByRole('alert')).toHaveText(
        'Código ou PIN inválido.',
      )
      await patient.getByLabel('PIN', { exact: true }).fill(nextPin)
      await patient.getByRole('button', { name: 'Ver minha jornada' }).click()
      await expect(
        patient.getByRole('heading', { name: 'Pré-natal' }),
      ).toBeVisible()
      await expect(patient.getByText(code, { exact: true })).toBeVisible()
    } finally {
      await manager.close()
    }
  } finally {
    await patient.close()
  }
})
