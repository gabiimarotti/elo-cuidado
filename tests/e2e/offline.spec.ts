import { expect, test } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const credentials = existsSync('.env.demo.local')
  ? parseEnv(readFileSync('.env.demo.local', 'utf8'))
  : null

test('ACS mantém a fila, registra visita offline, recarrega e sincroniza o mesmo evento', async ({
  page,
  context,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await context.addInitScript(() => {
    const original = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (url.includes('/rest/v1/lembretes_simulados?'))
        return new Response(
          JSON.stringify([
            {
              id: 'reminder-previous',
              codigo_paciente: 'PAC-002',
              microarea_id: 'MICRO-01',
              created_at: '2026-12-20T12:34:00Z',
            },
            {
              id: 'reminder-other-area',
              codigo_paciente: 'PAC-002',
              microarea_id: 'MICRO-02',
              created_at: '2026-12-21T12:34:00Z',
            },
          ]),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      const visit = url.endsWith('/rest/v1/rpc/registrar_visita')
      const reminder = url.endsWith('/rest/v1/rpc/registrar_lembrete')
      if (!visit && !reminder) return original(input, init)
      const body = JSON.parse(
        typeof init?.body === 'string'
          ? init.body
          : input instanceof Request
            ? await input.clone().text()
            : '{}',
      )
      const key = visit ? 'offline-test-calls' : 'offline-test-reminders'
      const calls = JSON.parse(sessionStorage.getItem(key) || '[]')
      calls.push(body)
      sessionStorage.setItem(key, JSON.stringify(calls))
      if (sessionStorage.getItem('offline-test-fail') === 'true')
        return new Response(JSON.stringify({ message: 'Falha simulada' }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        })
      return new Response(
        JSON.stringify(
          visit
            ? {
                event_id: body.p_event_id,
                status_busca_ativa: body.p_novo_status,
                synced_at: new Date().toISOString(),
              }
            : { id: body.p_id, created_at: new Date().toISOString() },
        ),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }
  })
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('acs1@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS1_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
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
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  const patient = page.getByRole('article').filter({ hasText: 'PAC-002' })
  await patient
    .getByRole('button', { name: 'Registrar visita/contato' })
    .click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Resultado').selectOption('Contato realizado')
  await dialog
    .getByLabel('Observação curta')
    .fill('Teste offline fictício da automação')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  await expect(
    patient.getByText('Contato realizado', { exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  await patient.getByRole('button', { name: 'Ver histórico' }).click()
  await expect(
    page.getByRole('dialog').getByText('Teste offline fictício da automação'),
  ).toBeVisible()
  await expect(
    page
      .getByRole('dialog')
      .getByText('Aguardando sincronização', { exact: false }),
  ).toBeVisible()
  const priorReminder = await page.evaluate(() =>
    new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date('2026-12-20T12:34:00Z')),
  )
  await expect(
    page.getByRole('region', { name: 'Último lembrete enviado' }),
  ).toContainText(priorReminder)
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  const calls = () =>
    page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('offline-test-calls') || '[]'),
    )
  expect(await calls()).toHaveLength(0)
  await page.evaluate(() => sessionStorage.setItem('offline-test-fail', 'true'))
  await context.setOffline(false)
  await expect(
    page.getByText('Conexão indisponível', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  const failed = await calls()
  expect(failed.length).toBeGreaterThanOrEqual(1)
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/$/)
  const callsAfterLogout = await calls()
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('acs2@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS2_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('7 registros', { exact: true })).toBeVisible()
  await expect(page.getByText('PAC-002', { exact: true })).toHaveCount(0)
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toHaveCount(0)
  expect(await calls()).toHaveLength(callsAfterLogout.length)
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('acs1@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS1_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('Conexão indisponível', { exact: true }),
  ).toBeVisible()
  await page.evaluate(() => sessionStorage.removeItem('offline-test-fail'))
  await page.getByRole('button', { name: 'Sincronizar agora' }).click()
  await expect(page.getByText('Sincronizado', { exact: true })).toBeVisible({
    timeout: 20_000,
  })
  const sent = await calls()
  expect(sent.length).toBeGreaterThan(failed.length)
  expect(
    new Set(sent.map((call: { p_event_id: string }) => call.p_event_id)).size,
  ).toBe(1)
  expect(sent[0].p_codigo_paciente).toBe('PAC-002')
  expect(sent[0].p_origem_offline).toBe(true)
  expect(sent[0].p_event_id).toMatch(/^[0-9a-f-]{36}$/)
  await page.getByRole('button', { name: 'Sincronizar agora' }).click()
  await expect(page.getByText('Sincronizado', { exact: true })).toBeVisible()
  expect(await calls()).toHaveLength(sent.length)
  await context.setOffline(true)
  await patient.getByRole('button', { name: 'Enviar lembrete' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar lembrete' })
    .click()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  await patient.getByRole('button', { name: 'Ver histórico' }).click()
  const reminderRegion = page.getByRole('region', {
    name: 'Último lembrete enviado',
  })
  await expect(reminderRegion).toContainText(priorReminder)
  await expect(reminderRegion).toContainText(
    'Lembrete aguardando sincronização',
  )
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  // An expired session can be discarded by the auth SDK while in the field.
  // Simulate that storage state without exposing or altering a real token.
  await page.evaluate(() => {
    const authKey = Object.keys(localStorage).find((key) =>
      /^sb-.*-auth-token$/.test(key),
    )
    if (!authKey) throw new Error('Sessão de demonstração não encontrada')
    localStorage.removeItem(authKey)
  })
  await page.reload()
  await expect(
    page.getByText('1 registro aguardando sincronização', { exact: true }),
  ).toBeVisible()
  await context.setOffline(false)
  await expect(page).toHaveURL(/\/equipe$/)
  await page.getByLabel('E-mail').fill('acs1@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS1_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByText('Sincronizado', { exact: true })).toBeVisible({
    timeout: 20_000,
  })
  const reminders = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem('offline-test-reminders') || '[]'),
  )
  expect(reminders).toHaveLength(1)
  expect(reminders[0].p_codigo_paciente).toBe('PAC-002')
  expect(reminders[0].p_id).toMatch(/^[0-9a-f-]{36}$/)
  await patient.getByRole('button', { name: 'Ver histórico' }).click()
  await expect(reminderRegion).toBeVisible()
  await expect(reminderRegion).not.toContainText(priorReminder)
  await expect(reminderRegion).not.toContainText(
    'Lembrete aguardando sincronização',
  )
  const sentText = await reminderRegion.locator('p').innerText()
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await patient.getByRole('button', { name: 'Ver histórico' }).click()
  await expect(reminderRegion.locator('p')).toHaveText(sentText)
})

test('a paciente consulta a última jornada offline com PIN válido', async ({
  page,
  context,
}) => {
  test.skip(!existsSync('.env.local'), 'Configuração Supabase necessária')
  await context.addInitScript(() => {
    const original = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (
        url.endsWith('/rest/v1/rpc/jornada_paciente') &&
        sessionStorage.getItem('offline-test-revoke') === 'true'
      )
        return new Response('null', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      return original(input, init)
    }
  })
  await page.goto('/paciente')
  await page.getByLabel('Código da paciente').fill('PAC-005')
  await page.getByLabel('PIN', { exact: true }).fill('1005')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByText('4 de 7 consultas registradas')).toBeVisible()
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
  await context.setOffline(true)
  await page.reload()
  await page.getByLabel('Código da paciente').fill('PAC-005')
  await page.getByLabel('PIN', { exact: true }).fill('9999')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByRole('alert')).toContainText('Código ou PIN')
  await page.getByLabel('PIN', { exact: true }).fill('1005')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByText('4 de 7 consultas registradas')).toBeVisible()
  await expect(
    page.getByText('Jornada salva offline', { exact: false }),
  ).toBeVisible()
  await page.evaluate(() =>
    sessionStorage.setItem('offline-test-revoke', 'true'),
  )
  await context.setOffline(false)
  await expect(page.getByRole('alert')).toContainText('Código ou PIN inválido')
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('elo-cuidado-v1')
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
        try {
          return await new Promise<boolean>((resolve, reject) => {
            const request = db
              .transaction('patient_journeys')
              .objectStore('patient_journeys')
              .get('PAC-005')
            request.onsuccess = () => resolve(Boolean(request.result))
            request.onerror = () => reject(request.error)
          })
        } finally {
          db.close()
        }
      }),
    )
    .toBe(false)
  await context.setOffline(true)
  await page.reload()
  await page.getByLabel('Código da paciente').fill('PAC-005')
  await page.getByLabel('PIN', { exact: true }).fill('1005')
  await page.getByRole('button', { name: 'Ver minha jornada' }).click()
  await expect(page.getByRole('alert')).toContainText('Código ou PIN')
})

test('duas abas sincronizam a mesma fila local sem repetir o envio', async ({
  page,
  context,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await context.addInitScript(() => {
    const original = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input)
      if (!url.endsWith('/rest/v1/rpc/registrar_visita'))
        return original(input, init)
      const body = JSON.parse(
        typeof init?.body === 'string'
          ? init.body
          : input instanceof Request
            ? await input.clone().text()
            : '{}',
      )
      const sent = JSON.parse(localStorage.getItem('multi-tab-visits') || '[]')
      sent.push(body.p_event_id)
      localStorage.setItem('multi-tab-visits', JSON.stringify(sent))
      await new Promise((resolve) => setTimeout(resolve, 500))
      return new Response(
        JSON.stringify({
          event_id: body.p_event_id,
          status_busca_ativa: body.p_novo_status,
          synced_at: new Date().toISOString(),
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      )
    }
  })
  await page.goto('/equipe')
  await page.getByLabel('E-mail').fill('acs1@elo-demo.local')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(credentials!.DEMO_ACS1_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  const second = await context.newPage()
  await second.goto('/acs')
  await expect(second.getByText('8 registros', { exact: true })).toBeVisible()
  await context.setOffline(true)
  const patient = page.getByRole('article').filter({ hasText: 'PAC-002' })
  await patient
    .getByRole('button', { name: 'Registrar visita/contato' })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Salvar registro' })
    .click()
  for (const tab of [page, second]) {
    await expect(
      tab.getByText('1 registro aguardando sincronização', { exact: true }),
    ).toBeVisible()
  }
  await context.setOffline(false)
  for (const tab of [page, second]) {
    await expect(tab.getByText('Sincronizado', { exact: true })).toBeVisible({
      timeout: 20_000,
    })
  }
  const sent = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('multi-tab-visits') || '[]'),
  )
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatch(/^[0-9a-f-]{36}$/)
})
