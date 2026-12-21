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

## Emissão de acesso à paciente

Em uma paciente da fila ACS ou do painel UBS, selecione **Gerar acesso** e confirme a emissão. O cartão apresenta o código, um PIN de seis dígitos, o link da jornada e um QR Code. Os ícones de cópia ao lado do código e do PIN permitem copiar cada campo individualmente. Uma nova emissão substitui o PIN de seis dígitos anterior. Os PINs fixos de quatro dígitos pertencem exclusivamente aos registros sintéticos de demonstração e permanecem válidos para facilitar a avaliação do hackathon. A emissão requer conexão e autorização da equipe. Uma jornada já consultada pode continuar disponível no dispositivo offline até a próxima verificação online.

Para verificar a funcionalidade sem modificar o ambiente publicado, utilize a instância local `elo-acesso-local` do Supabase. Em um Mac Apple Silicon com CLI compatível, o comando experimental `SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 npx supabase stack start --runtime native --stack elo-acesso-local --exclude realtime,storage,functions,studio,mail,analytics,pooler --eager` inicia o banco, a autenticação e a API locais. Configure `.env.review.local` com a URL e a chave pública dessa instância e as três credenciais sintéticas. Com os perfis de demonstração provisionados, execute `npm run build -- --mode review` ou `npm run dev -- --mode review` para usar somente o ambiente local. Os testes de emissão real em `tests/e2e/patient-access.spec.ts` exigem `VITE_SUPABASE_URL=http://127.0.0.1:54321` no ambiente do processo de teste.

## Verificações

```sh
npm run lint
npm test
npx playwright install chromium webkit
npm run test:e2e
npm run build
npm run preview
```

Os testes E2E utilizam uma prévia do build de produção na porta 4174 (a prévia manual usa 4173) e verificam as entradas, autenticação, filtros, jornada, chamadas de visita/lembrete e carregamento offline dos guias. Os fluxos de equipe usam `.env.local` e `.env.demo.local`. Os testes também verificam a fila persistente, o registro de visitas offline, a recuperação após falha de envio e o acesso offline à jornada por PIN.

## Testar o modo offline

O service worker é gerado no build de produção. Para testar localmente, execute `npm run build` e `npm run preview -- --host 127.0.0.1` e abra `http://127.0.0.1:4173`.

- Entre online como ACS e aguarde o carregamento da sua microárea.
- Desconecte a rede ou use a opção Offline do navegador. A fila e o histórico já baixados continuam acessíveis após recarregar a página.
- Registre uma visita ou lembrete. O aplicativo salva a ação no IndexedDB e mostra a quantidade pendente.
- Reconecte a rede. Os registros são enviados automaticamente com o mesmo UUID, inclusive em novas tentativas.
- Ao sair da conta, os registros locais pendentes são preservados e ficam disponíveis para sincronização pela mesma conta.
- Os guias educativos ficam disponíveis após o primeiro acesso online. A jornada da paciente previamente consultada é armazenada criptografada e pode ser aberta offline com o PIN demonstrativo.
- A visão consolidada da gestora requer conexão.

## Publicação na HostGator

Depois de confirmar o domínio e ativar o SSL no cPanel, gere o build estático:

```sh
npm run build
mkdir -p release
(cd dist && zip -FS -r ../release/elo-cuidado-hostgator.zip .)
```

O conteúdo de `dist/` inclui o `.htaccess` preparado para direcionar HTTP para HTTPS, servir os arquivos estáticos e abrir rotas internas da SPA. O arquivo ZIP contém o conteúdo diretamente na raiz.

No cPanel, confirme a pasta raiz do domínio e preserve os arquivos existentes antes de atualizar o site. Envie o ZIP pelo Gerenciador de Arquivos, extraia o conteúdo nessa pasta e confira a presença de `.htaccess` (arquivos ocultos habilitados). Preserve as diretivas geradas pelo cPanel, como o handler PHP existente, ao mesclar as regras do build. Para o domínio principal, normalmente a pasta é `public_html`. O pacote contém apenas o frontend compilado, as imagens e a configuração Apache.

Após publicar, confira o redirecionamento HTTPS, abertura direta de `/guias`, `/paciente`, `/equipe`, `/ubs` e `/acs`, autenticação e instalação PWA no celular. Teste a recarga em modo avião e a sincronização após reconectar.

[Gerenciador de arquivos do cPanel](https://suporte.hostgator.com.br/hc/pt-br/articles/30808065412371-Quais-as-funcionalidades-do-Gerenciador-de-Arquivos-do-cPanel) · [Configuração HTTPS](https://suporte.hostgator.com.br/hc/pt-br/articles/30814098005011-Como-ajustar-a-url-do-site-de-http-para-https)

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

## Fontes clínicas

O conteúdo educativo do MVP referencia as seguintes fontes oficiais:

- [INCA — detecção precoce do câncer do colo do útero](https://www.gov.br/inca/pt-br/assuntos/gestor-e-profissional-de-saude/controle-do-cancer-do-colo-do-utero/acoes/deteccao-precoce) e [manual de implantação do DNA-HPV](https://ninho.inca.gov.br/jspui/bitstream/123456789/17510/3/Manual%20DNA%20HPV.pdf).
- [Secretaria Municipal de Saúde de Ribeirão Preto — guia de autocoleta](https://www.ribeiraopreto.sp.gov.br/portal/pdf/saude632.pdf#page=40).
- [Ministério da Saúde — Portaria GM/MS nº 5.350/2024, art. 7º e 7ºB](https://bvsms.saude.gov.br/bvs/saudelegis/gm/2024/prt5350_13_09_2024.html).
- [Ministério da Saúde — Caderneta Brasileira da Gestante, seções 2.6 e 6.2](https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/s/saude-da-mulher/publicacoes/caderneta-brasileira-da-gestante.pdf).

## Integração Codex

O arquivo de configuração do Codex em `.codex/config.toml` contém a integração MCP restrita ao projeto de demonstração e somente leitura, com autenticação via `codex mcp login supabase`.

**Privacidade:** todos os dados clínicos e pessoais usados no MVP devem ser sintéticos. Conteúdo educativo não substitui a avaliação de um profissional de saúde.

## Acessos públicos de demonstração e identidade visual

Os campos `VITE_DEMO_ACS1_PASSWORD`, `VITE_DEMO_ACS2_PASSWORD` e `VITE_DEMO_GESTORA_PASSWORD` são opcionais e públicos no build. Configure somente as senhas das três contas sintéticas da demonstração. Nunca utilize senhas de contas reais ou administrativas nessas variáveis.

Foto ilustrativa da página inicial fornecida pela autora do projeto.
