import { expect, test, type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

const credentials = existsSync('.env.demo.local')
  ? parseEnv(readFileSync('.env.demo.local', 'utf8'))
  : null

// The UI write tests intercept RPCs. Service workers can bypass page routing.
test.use({ serviceWorkers: 'block' })

async function login(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByRole('link', { name: 'Sou da equipe UBS / ACS' }).click()
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Entrar' }).click()
}

test('a gestora vê as 15 pacientes e filtra por microárea', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await login(
    page,
    'gestora@elo-demo.local',
    credentials!.DEMO_GESTORA_PASSWORD,
  )
  await expect(page).toHaveURL(/\/ubs$/)
  await expect(page.getByRole('heading', { name: 'Painel UBS' })).toBeVisible()
  await expect(page.getByText('15 registros', { exact: true })).toBeVisible()
  await expect(
    page.getByRole('progressbar', { name: 'DNA-HPV em dia' }),
  ).toHaveAttribute('aria-valuetext', '2 de 6 pacientes em dia')
  const prenatal = page.getByRole('article').filter({ hasText: 'PAC-005' })
  await expect(prenatal.getByText('4 de 7 consultas registradas')).toBeVisible()
  await expect(
    prenatal.getByRole('listitem', { name: 'Consulta 4: registrada' }),
  ).toBeVisible()
  await expect(
    prenatal.getByRole('listitem', { name: 'Consulta 5: etapa atual' }),
  ).toBeVisible()
  await page.getByLabel('Microárea').selectOption('MICRO-01')
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await expect(page.getByText('PAC-009', { exact: true })).toHaveCount(0)
  await page.goto('/acs')
  await expect(page).toHaveURL(/\/ubs$/)
})

test('ACS consulta somente sua microárea e registra contato pelo formulário', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await page.route('**/rest/v1/lembretes_simulados?*', (route) =>
    route.fulfill({ json: [] }),
  )
  await login(page, 'acs1@elo-demo.local', credentials!.DEMO_ACS1_PASSWORD)
  await expect(page).toHaveURL(/\/acs$/)
  await expect(
    page.getByRole('heading', { name: 'Fila de busca ativa' }),
  ).toBeVisible()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  await expect(page.getByText('PAC-009', { exact: true })).toHaveCount(0)
  await page
    .getByRole('group', { name: 'Filtrar linha de cuidado' })
    .getByRole('button', { name: 'Pré-natal' })
    .click()
  await expect(page.getByText('3 registros', { exact: true })).toBeVisible()
  const prenatal = page.getByRole('article').filter({ hasText: 'PAC-005' })
  await expect(prenatal.getByText('4 de 7 consultas registradas')).toBeVisible()
  await expect(
    prenatal.getByRole('listitem', { name: 'Consulta 5: etapa atual' }),
  ).toBeVisible()
  await page
    .getByRole('group', { name: 'Filtrar linha de cuidado' })
    .getByRole('button', { name: 'Todos' })
    .click()
  await page.reload()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  const card = page.getByRole('article').filter({ hasText: 'PAC-001' })
  await expect(card.getByText('PAC-001', { exact: true })).toBeVisible()
  await card.getByRole('button', { name: 'Registrar visita/contato' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Resultado').selectOption('Contato realizado')
  await dialog.getByLabel('Observação curta').fill('Contato de teste fictício')
  let visitMocked = 0
  await page.route('**/rest/v1/rpc/registrar_visita', async (route) => {
    visitMocked += 1
    const body = route.request().postDataJSON()
    expect(body.p_codigo_paciente).toBe('PAC-001')
    expect(body.p_novo_status).toBe('Contato realizado')
    await route.fulfill({
      json: {
        event_id: body.p_event_id,
        status_busca_ativa: 'Contato realizado',
        synced_at: new Date().toISOString(),
      },
    })
  })
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Visita registrada' }),
  ).toBeVisible()
  expect(visitMocked).toBe(1)
  await card.getByRole('button', { name: 'Ver histórico' }).click()
  await expect(
    page
      .getByRole('dialog')
      .getByRole('heading', { name: 'Histórico de visitas' }),
  ).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Último lembrete enviado' }),
  ).toContainText('Nenhum lembrete registrado.')
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  await card.getByRole('button', { name: 'Enviar lembrete' }).click()
  await expect(
    page.getByRole('dialog').getByText(/Data demonstrativa/),
  ).toBeVisible()
  let reminderMocked = 0
  await page.route('**/rest/v1/rpc/registrar_lembrete', async (route) => {
    reminderMocked += 1
    const body = route.request().postDataJSON()
    expect(body.p_codigo_paciente).toBe('PAC-001')
    expect(body.p_conteudo_previa).toContain('UBS Modelo Centro')
    await route.fulfill({
      json: { id: body.p_id, created_at: new Date().toISOString() },
    })
  })
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Registrar lembrete' })
    .click()
  await expect(
    page.getByText('Lembrete registrado', { exact: true }),
  ).toBeVisible()
  expect(reminderMocked).toBe(1)
  await card.getByRole('button', { name: 'Ver histórico' }).click()
  const lastReminder = page.getByRole('region', {
    name: 'Último lembrete enviado',
  })
  await expect(lastReminder.locator('p')).toHaveText(
    /\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}/,
  )
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  const otherPatient = page.getByRole('article').filter({ hasText: 'PAC-002' })
  await otherPatient.getByRole('button', { name: 'Ver histórico' }).click()
  await expect(lastReminder).toContainText('Nenhum lembrete registrado.')
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/acs')
  await expect(page).toHaveURL(/\/equipe$/)
  await login(page, 'acs2@elo-demo.local', credentials!.DEMO_ACS2_PASSWORD)
  await expect(page.getByText('7 registros', { exact: true })).toBeVisible()
  await expect(page.getByText('PAC-001', { exact: true })).toHaveCount(0)
  await expect(page.getByText('PAC-009', { exact: true })).toBeVisible()
})

test('recupera falha transitória ao consultar o perfil', async ({ page }) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  let requests = 0
  await page.route(/\/rest\/v1\/perfis_equipe\?/, async (route) => {
    requests += 1
    if (requests === 1)
      await route.fulfill({
        status: 400,
        json: { message: 'Falha temporária' },
      })
    else await route.continue()
  })
  await login(page, 'acs1@elo-demo.local', credentials!.DEMO_ACS1_PASSWORD)
  await expect(page.getByRole('alert')).toContainText('Perfil da equipe')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page).toHaveURL(/\/acs$/)
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
})

test('uma atualização mais recente prevalece sobre a consulta inicial atrasada', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  let calls = 0
  let release!: () => void
  let started!: () => void
  const firstStarted = new Promise<void>((resolve) => {
    started = resolve
  })
  const releaseFirst = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(/\/rest\/v1\/busca_ativa\?/, async (route) => {
    const call = ++calls
    const response = await route.fetch()
    const data = await response.json()
    if (call === 1) {
      started()
      await releaseFirst
      await route.fulfill({ response, json: data })
    } else await route.fulfill({ response, json: data.slice(0, 2) })
  })
  try {
    await login(
      page,
      'gestora@elo-demo.local',
      credentials!.DEMO_GESTORA_PASSWORD,
    )
    await firstStarted
    await page.getByRole('button', { name: 'Sincronizar agora' }).click()
    await expect(page.getByText('2 registros', { exact: true })).toBeVisible()
    const response = page.waitForResponse(/\/rest\/v1\/busca_ativa\?/)
    release()
    await response
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await expect(page.getByText('2 registros', { exact: true })).toBeVisible()
    await expect(page.getByText('15 registros', { exact: true })).toHaveCount(0)
  } finally {
    release()
  }
})

test('ACS busca por código, vê filtros vazios e restaura a lista original', async ({
  page,
}) => {
  test.skip(!credentials, 'Credenciais locais de demonstração necessárias')
  await login(page, 'acs1@elo-demo.local', credentials!.DEMO_ACS1_PASSWORD)
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
  const filterButton = page.getByRole('button', {
    name: 'Filtros',
    exact: true,
  })
  if (await filterButton.isVisible()) await filterButton.click()
  await page.getByLabel('Buscar paciente').fill('PAC-003')
  await expect(page.getByText('1 registros', { exact: true })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('article')).toContainText('PAC-003')
  await page.getByLabel('Buscar paciente').fill('PAC-999')
  await expect(
    page.getByText('Nenhum registro para os filtros selecionados.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Limpar', exact: true }).click()
  await expect(page.getByText('8 registros', { exact: true })).toBeVisible()
})
