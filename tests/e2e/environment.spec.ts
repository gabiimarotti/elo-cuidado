import { expect, test } from '@playwright/test'
import { existsSync } from 'node:fs'

test('abre a seleção inicial de perfis', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Elo Cuidado' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Sou da equipe UBS / ACS' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sou paciente' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Guias de saúde da mulher' }),
  ).toBeVisible()
})

test('a paciente acessa sua jornada fictícia no Supabase', async ({ page }) => {
  test.skip(
    !existsSync('.env.local'),
    'A configuração local do Supabase ainda não foi criada.',
  )
  await page.goto('/paciente')
  await page.getByLabel('Código da paciente').fill('PAC-001')
  await page.getByLabel('PIN', { exact: true }).fill('9999')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByRole('alert')).toHaveText('Código ou PIN inválido.')
  await page
    .getByRole('button', { name: 'Preencher dados de demonstração' })
    .click()
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(
    page.getByRole('heading', { name: 'DNA-HPV', exact: true }),
  ).toBeVisible({
    timeout: 15_000,
  })
  await expect(page.getByText('PAC-001', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('listitem', { name: 'Agendar: etapa atual' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Situação atual' }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Seu próximo passo' }),
  ).toContainText('Agende seu exame com a equipe da UBS.')
  await expect(
    page.getByRole('region', { name: 'Seu próximo passo' }).getByRole('button'),
  ).toHaveCount(0)
  await expect(page.getByText(/não realizam diagnóstico/)).toBeVisible()
})

test('a gestante visualiza quatro das sete consultas registradas', async ({
  page,
}) => {
  test.skip(
    !existsSync('.env.local'),
    'A configuração local do Supabase ainda não foi criada.',
  )
  await page.goto('/paciente')
  await page.getByLabel('Código da paciente').fill('PAC-005')
  await page.getByLabel('PIN', { exact: true }).fill('1005')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Pré-natal' })).toBeVisible()
  await expect(page.getByText('4 de 7 consultas registradas')).toBeVisible()
  await expect(
    page.getByRole('listitem', { name: 'Consulta 4: registrada' }),
  ).toBeVisible()
  await expect(
    page.getByRole('listitem', { name: 'Consulta 5: etapa atual' }),
  ).toBeVisible()
  await expect(
    page.getByText('Próxima consulta prevista em 5 dias'),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Seu próximo passo' }),
  ).toContainText('Confirme sua 5ª consulta de pré-natal com a UBS.')
})

test('o app shell permanece acessível offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => resolve(),
          { once: true },
        )
      })
    }
  })
  await expect(page.locator('.connection')).toHaveText('Online')
  await expect(
    page.locator('.connection .connection-cloud-online'),
  ).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Elo Cuidado' })).toBeVisible()
  await expect(page.locator('.connection')).toHaveText('Offline')
  await expect(page.locator('.connection')).toHaveClass(/is-offline/)
  await expect(page.locator('.connection .lucide-cloud-off')).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('.hero-visual img')
        .evaluate(
          (image: HTMLImageElement) => image.complete && image.naturalWidth > 0,
        ),
    )
    .toBe(true)
  await page.getByRole('link', { name: 'Guias de saúde da mulher' }).click()
  await expect(
    page.getByRole('heading', { name: 'Guias de saúde da mulher' }),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Sinais de alerta' }),
  ).toBeVisible()
  await expect(page.getByText(/SAMU \(192\)/).last()).toBeVisible()
})

test('a paciente consulta puerpério, encerra a jornada e acessa os guias', async ({
  page,
}) => {
  test.skip(!existsSync('.env.local'), 'Configuração Supabase necessária')
  await page.goto('/paciente')
  await page.getByLabel('Código da paciente').fill('PAC-003')
  await page.getByLabel('PIN', { exact: true }).fill('1003')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Puerpério' })).toBeVisible()
  await expect(page.getByText('Visita puerperal pendente')).toBeVisible()
  await expect(
    page.getByRole('listitem', { name: 'Visita: etapa atual' }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Seu próximo passo' }),
  ).toContainText('Combine a visita domiciliar com a equipe da UBS.')
  await page.getByRole('button', { name: 'Sair da jornada' }).click()
  await expect(page.getByLabel('PIN', { exact: true })).toHaveValue('')
  await page
    .getByRole('link', { name: 'Acessar guias de saúde sem login' })
    .click()
  await expect(
    page.getByRole('heading', { name: 'Guias de saúde da mulher' }),
  ).toBeVisible()
})
