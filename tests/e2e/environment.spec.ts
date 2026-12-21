import { expect, test } from '@playwright/test'
import { existsSync } from 'node:fs'

test('abre a tela inicial de verificação', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Elo Cuidado' })).toBeVisible()
  await expect(page.getByText('Ambiente de desenvolvimento')).toBeVisible()
})

test('a aplicação conecta ao Supabase hospedado', async ({ page }) => {
  test.skip(
    !existsSync('.env.local'),
    'A configuração local do Supabase ainda não foi criada.',
  )
  await page.goto('/')
  await expect(page.getByText('Supabase: conectado')).toBeVisible({
    timeout: 15_000,
  })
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
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Elo Cuidado' })).toBeVisible()
  await expect(page.getByText('Offline', { exact: true })).toBeVisible()
})
