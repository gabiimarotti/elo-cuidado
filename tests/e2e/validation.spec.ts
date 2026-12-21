import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const credentials = existsSync('.env.demo.local')
  ? parseEnv(readFileSync('.env.demo.local', 'utf8'))
  : null

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target,
        failureSummary,
      })),
    })),
  ).toEqual([])
}

async function checkLayout(page: Page) {
  const geometry = await page.evaluate(() => ({
    viewport: innerWidth,
    width: document.documentElement.scrollWidth,
    shortTargets: [...document.querySelectorAll('button, a, input, select')]
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.height < 43.9 &&
          getComputedStyle(element).visibility !== 'hidden'
        )
      })
      .map(
        (element) =>
          element.getAttribute('aria-label') || element.textContent?.trim(),
      ),
  }))
  expect(geometry.width).toBeLessThanOrEqual(geometry.viewport)
  expect(geometry.shortTargets).toEqual([])
}

test('páginas públicas têm contraste, navegação e aviso clínico acessíveis', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Elo Cuidado' })).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page.goto('/guias')
  await expect(
    page.getByRole('heading', { name: 'Guias de saúde da mulher' }),
  ).toBeVisible()
  await expect(page.locator('.guide-steps').getByRole('listitem')).toHaveCount(
    5,
  )
  await expect(
    page.locator('.guide-milestones').getByRole('listitem'),
  ).toHaveCount(3)
  await expect(
    page.locator('.guide-steps, .guide-milestones').getByRole('button'),
  ).toHaveCount(0)
  const alerts = page.locator('.alert-guide')
  await expect(alerts.getByRole('note')).toContainText('SAMU (192)')
  await expect(alerts.getByRole('note')).toContainText('não substituem')
  await checkLayout(page)
  await checkAccessibility(page)
  await page.goto('/equipe')
  await expect(page.getByLabel('E-mail')).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page.goto('/paciente')
  await expect(page.getByLabel('Código da paciente')).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
})

test('jornada, fila, painel e modais da equipe passam na verificação de acessibilidade', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await page.goto('/paciente')
  await page.getByLabel('Código da paciente').fill('PAC-005')
  await page.getByLabel('PIN', { exact: true }).fill('1005')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByText('4 de 7 consultas registradas')).toBeVisible()
  await expect(page.getByRole('note')).toContainText('SAMU (192)')
  await checkLayout(page)
  await checkAccessibility(page)
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('acs1@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS1_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page
    .getByRole('button', { name: 'Registrar visita/contato' })
    .first()
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enviar lembrete' }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page.keyboard.press('Escape')
  await page.goto('/ubs')
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
  await page.getByRole('button', { name: 'Sair' }).click()
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('gestora@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_GESTORA_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('15 registros', { exact: true })).toBeVisible()
  await checkLayout(page)
  await checkAccessibility(page)
})

test('manifest e recursos de instalação PWA são válidos', async ({
  page,
  request,
  browserName,
}) => {
  await page.goto('/')
  const manifestPath = await page
    .locator('link[rel="manifest"]')
    .getAttribute('href')
  expect(manifestPath).toBeTruthy()
  const manifestResponse = await request.get(manifestPath!)
  expect(manifestResponse.ok()).toBeTruthy()
  const manifest = await manifestResponse.json()
  expect(manifest).toMatchObject({
    name: 'Elo Cuidado',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'pt-BR',
  })
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(
      (entry: { sizes: string }) => entry.sizes === `${size}x${size}`,
    )
    const response = await request.get(icon.src)
    expect(response.ok()).toBeTruthy()
    const body = await response.body()
    expect(body.readUInt32BE(16)).toBe(size)
    expect(body.readUInt32BE(20)).toBe(size)
  }
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => resolve(),
          { once: true },
        ),
      )
  })
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    const result = await cdp.send('Page.getInstallabilityErrors')
    expect(result.installabilityErrors).toEqual([])
    await cdp.detach()
  }
})

test('os três perfis de demonstração preenchem o acesso completo', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await page.goto('/equipe')
  for (const demo of [
    {
      label: 'ACS · Microárea 01',
      email: 'acs1@elo-demo.local',
      password: credentials!.DEMO_ACS1_PASSWORD,
    },
    {
      label: 'ACS · Microárea 02',
      email: 'acs2@elo-demo.local',
      password: credentials!.DEMO_ACS2_PASSWORD,
    },
    {
      label: 'Gestora UBS',
      email: 'gestora@elo-demo.local',
      password: credentials!.DEMO_GESTORA_PASSWORD,
    },
  ]) {
    await page.getByRole('button', { name: demo.label, exact: true }).click()
    await expect(page.getByLabel('E-mail')).toHaveValue(demo.email)
    // Compare without exposing the demo password in failure output.
    expect(
      (await page.getByLabel('Senha', { exact: true }).inputValue()) ===
        demo.password,
    ).toBe(true)
  }
  await page
    .getByRole('button', { name: 'ACS · Microárea 01', exact: true })
    .click()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
})
