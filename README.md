# Elo Cuidado

PWA de demonstração para busca ativa e continuidade do cuidado em saúde da mulher. O MVP do hackathon Tech Girls está descrito em [elo_cuidado_especificacao_mvp.md](elo_cuidado_especificacao_mvp.md). A interface inclui login da equipe, dashboard, fila ACS, registro de visitas, histórico, lembretes simulados, área da paciente e guias educativos.

## Requisitos

- Node.js 24 LTS e npm
- Git e VS Code
- Chrome para inspeção manual e Playwright para testes automatizados
- Projeto Supabase hospedado, com dados fictícios

## Rodar localmente

```sh
npm ci
npm run dev
```

Abra `http://localhost:5173` no navegador. Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` para conectar o ambiente ao projeto Supabase. Use somente a chave pública publishable no frontend. O arquivo `.env.local` é ignorado pelo Git.

Para entrar como ACS ou gestora, selecione o e-mail de demonstração desejado e use a senha correspondente no arquivo local `.env.demo.local`. Na jornada da paciente, o código fictício `PAC-001` e o PIN `1234` permitem experimentar o acesso público restrito.

## Verificações

```sh
npm run lint
npm test
npx playwright install chromium webkit
npm run test:e2e
npm run build
npm run preview
```

Os testes E2E utilizam o build de produção no localhost e verificam as entradas, autenticação, filtros, jornada, chamadas de visita/lembrete e carregamento offline dos guias. Os fluxos de equipe usam `.env.local` e `.env.demo.local`. O cache persistente da fila e o envio de ações offline serão implementados na etapa de sincronização.

## Supabase

O projeto usa Supabase hospedado, sem Docker local. Para uma nova máquina, autentique o CLI e faça o vínculo com seu projeto:

```sh
npx supabase login
npx supabase link --project-ref <referencia-do-projeto>
npx supabase db query --remote --read-only 'select 1 as conectado'
```

As migrações em `supabase/migrations/` criam as quatro tabelas, as políticas RLS, as RPCs transacionais e 15 registros fictícios. Para aplicá-las ao projeto de demonstração vinculado:

```sh
npx supabase db push --remote --skip-vault --yes
```

O cadastro público de usuários fica desativado. As contas de demonstração são provisionadas pela API administrativa a partir do computador de desenvolvimento, seguindo as instruções em [supabase/README.md](supabase/README.md). Os testes do backend utilizam uma transação com rollback e logins reais da demonstração:

```sh
npm run test:backend
```

O arquivo de configuração do Codex em `.codex/config.toml` contém a integração MCP restrita ao projeto de demonstração e somente leitura, com autenticação via `codex mcp login supabase`.

**Privacidade:** todos os dados clínicos e pessoais usados no MVP devem ser sintéticos. Conteúdo educativo não substitui a avaliação de um profissional de saúde.
