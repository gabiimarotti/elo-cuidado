# Elo Cuidado — Especificação Completa do Projeto e MVP (PWA Mobile-First & Offline-First)

Documento mestre de contexto, requisitos, arquitetura e restrições técnicas para guiar o desenvolvimento do MVP **Elo Cuidado** no hackathon feminino **Tech Girls** (tema: Saúde Pública no Brasil / SUS).

---

## 1. Cenário do Hackathon e Contexto da Escolha

- **Evento:** Hackathon feminino (**Tech Girls**).
- **Tema oficial:** Saúde Pública no Brasil (Sistema Único de Saúde — SUS).
- **Desafio proposto:** Criar uma solução tecnológica real, viável e implementável atualmente para resolver um problema concreto enfrentado pela sociedade brasileira na saúde pública.
- **Processo de definição:** Foram estudados gargalos atuais do SUS (2025–2026) e submetidas 3 propostas viáveis à votação do time por enquete pública (Elo Cuidado, Mapa de Acolhimento RAPS e Dose Completa). A proposta vencedora escolhida para produção é o **Elo Cuidado: Busca Ativa para Saúde da Mulher (DNA-HPV e Rede Alyne)**.

---

## 2. Restrições Obrigatórias e Diretrizes Éticas (Regras Não Negociáveis)

O agente de desenvolvimento **deve respeitar rigorosamente** todas as regras abaixo durante a geração de código, interface, banco de dados e textos:

1. **Dados 100% Fictícios e Sintéticos (Privacidade / LGPD by Design):**
   - É **estritamente proibido** utilizar nomes reais de pessoas, CPFs reais, números de Cartão SUS reais, telefones reais, endereços reais ou dados clínicos verdadeiros.
   - Utilizar apenas identificadores sintéticos e anônimos (ex.: `PAC-001` a `PAC-015`, faixas etárias como `25–34 anos`, unidades fictícias como `UBS Modelo Centro` e microáreas fictícias como `Microárea 01` e `Microárea 02`).
2. **Aviso Clínico Obrigatório e Proibição de Diagnóstico:**
   - A aplicação **não realiza diagnóstico, não prescreve tratamentos e não substitui um profissional de saúde**.
   - Toda tela, modal ou cartão que mencione sintomas ou sinais de alerta (no pré-natal, puerpério ou saúde da mulher) **deve exibir um aviso fixo, visível e destacado** informando que o conteúdo é estritamente informativo e orientando procura imediata a uma UBS, maternidade, UPA ou serviço de emergência (**SAMU 192**).
3. **Solução Realista e Implementável Hoje:**
   - Não simular ou depender de integrações governamentais fechadas (ex.: API oficial do e-SUS ou Gov.br em produção) nem de aprovação externa da API oficial do WhatsApp para o MVP funcionar. Onde houver comunicação com a paciente, implementar um **simulador visual de lembrete** integrado à própria interface web.
4. **Arquitetura Mobile-First e Offline-First (PWA):**
   - Toda a interface deve ser projetada primeiro para **telas de smartphone** (uso em campo por Agentes Comunitários de Saúde e acesso fácil pela paciente no celular), mantendo boa adaptação para desktop na visão gerencial da UBS.
   - A aplicação deve ser um **Progressive Web App (PWA)** instalável e funcional sem internet após o primeiro carregamento.
5. **Infraestrutura Definida:**
   - **Hospedagem:** HostGator **Plano P** (hospedagem compartilhada cPanel) com **domínio gratuito** — exige **build estático** (SPA/PWA em `public_html`), **HTTPS ativo** (AutoSSL) e arquivo `.htaccess` para roteamento SPA.
   - **Banco de Dados e Autenticação:** **Supabase** (PostgreSQL + Supabase Auth + REST API + Row Level Security / RLS).

---

## 3. Panorama Atual do SUS e Definição do Problema (2025–2026)

O SUS completou 36 anos com forte capilaridade na Atenção Primária, mas enfrenta gargalos operacionais recorrentes: filas prolongadas para exames e especialistas, desigualdade regional, subfinanciamento e fragmentação no acompanhamento contínuo dos pacientes.

Dentro desse cenário, a saúde da mulher na Atenção Primária concentra duas prioridades nacionais urgentes que compartilham a **mesma dor operacional — a falha na busca ativa e na continuidade do cuidado entre a UBS e o território**:

### 3.1. Rastreamento do Câncer do Colo do Útero (Transição para DNA-HPV)
- O câncer do colo do útero ainda causa cerca de **20 mortes por dia** no Brasil.
- O Ministério da Saúde iniciou a substituição gradual do Papanicolau pelo teste molecular **DNA-HPV** no SUS, com meta de rastreamento organizado de **7 milhões de mulheres por ano (faixa de 25 a 64 anos)**, prevendo inclusive **autocoleta** para ampliar o acesso.
- O modelo de rastreamento organizado exige **chamar ativamente** mulheres que estão fora da janela de exame e acompanhar o retorno do resultado — tarefa que muitas UBS ainda tentam fazer em planilhas manuais ou cadernos de papel.

### 3.2. Pré-Natal e Puerpério (Rede Alyne)
- A razão de mortalidade materna no Brasil está em **55 óbitos por 100 mil nascidos vivos** — chegando a ser até **duas vezes maior entre mulheres negras** — impulsionada principalmente por causas evitáveis como hipertensão, hemorragia e infecção.
- A política da **Rede Alyne** estabelece marcos claros de cuidado:
  - Captação precoce da gestante até a **12ª semana de gestação**;
  - Mínimo de **7 consultas de pré-natal**;
  - Visita no **puerpério até o 7º dia pós-parto**.
- Sem alertas automatizados de "janela de cuidado" e sem ferramentas que funcionem offline nas visitas domiciliares dos Agentes Comunitários de Saúde (ACS), muitas gestantes e puérperas perdem o prazo ideal de atendimento.

---

## 4. Solução Proposta: Elo Cuidado

O **Elo Cuidado** é um PWA mobile-first e offline-first que atua como ponte digital entre a equipe da UBS (especialmente Agentes Comunitários de Saúde e enfermeiras) e as mulheres acompanhadas no território.

### 4.1. Objetivos do MVP
1. Dar à equipe da UBS/ACS visibilidade imediata das **pendências de busca ativa por janela de cuidado** (`DNA-HPV`, `Pré-Natal` e `Puerpério`) filtradas por microárea.
2. Permitir que o ACS **consulte sua fila e registre contatos/visitas em campo mesmo sem internet**, sincronizando automaticamente com o Supabase quando o sinal retornar.
3. Oferecer à mulher uma **Área da Paciente** leve e acessível pelo navegador, com sua linha do tempo simplificada, guias educativos offline (como autocoleta DNA-HPV e marcos da Rede Alyne) e cartão de sinais de alerta com aviso clínico obrigatório.

### 4.2. Regras de Priorização (Janelas de Cuidado)

| Linha de Cuidado | Critério de Prioridade Alta | Critério de Atenção (Média) | Critério Em Dia |
| :--- | :--- | :--- | :--- |
| **Puerpério (Rede Alyne)** | Puérpera entre o 1º e o 7º dia pós-parto sem visita registrada. | Retorno puerperal tardio pendente (até 42 dias). | Visita puerperal até o 7º dia registrada. |
| **Pré-Natal (Rede Alyne)** | Gestante próxima ou acima da 12ª semana sem 1ª consulta, ou com consulta atrasada fora da meta mínima de 7 consultas. | Próxima consulta prevista nos próximos 7 dias. | Consultas dentro do cronograma esperado. |
| **DNA-HPV (25 a 64 anos)** | Mulher na faixa etária sem rastreamento registrado na janela recomendada ou com retorno de resultado pendente. | Exame agendado aguardando comparecimento. | Rastreamento realizado e retorno concluído. |

---

## 5. Arquitetura Web, Stack Tecnológica e Hospedagem

### 5.1. Stack Recomendada para Produção do MVP
- **Framework Front-end:** React + Vite (TypeScript recomendado) — gera bundle estático otimizado (`dist/`), compatível com hospedagem compartilhada.
- **Estilização:** Tailwind CSS (abordagem mobile-first, alto contraste e tipografia legível).
- **PWA e Cache Offline:** `vite-plugin-pwa` (Workbox) gerando `manifest.webmanifest` e Service Worker com precache do App Shell e conteúdo educativo.
- **Armazenamento Local (Offline):** `Dexie.js` sobre **IndexedDB** para espelhar a fila da microárea e gerenciar a fila de sincronização (`sync_queue`).
- **Back-end e Banco de Dados:** **Supabase** (`@supabase/supabase-js`) com PostgreSQL, Supabase Auth e Row Level Security (RLS).
- **Ícones:** `lucide-react`.

### 5.2. Publicação na HostGator Plano P + Domínio Gratuito
- **Modelo de deploy:** build estático (`npm run build`) com upload do conteúdo de `dist/` para a pasta `public_html` via Gerenciador de Arquivos do cPanel ou FTP.
- **HTTPS obrigatório:** ativar **AutoSSL gratuito** no cPanel da HostGator e forçar redirecionamento para `https://`. Navegadores bloqueiam o registro de Service Workers (PWA offline) em `http://`.
- **Roteamento SPA (`.htaccess`):** incluir arquivo `.htaccess` na raiz de `public_html` para evitar erro 404 ao recarregar rotas internas (`/ubs`, `/acs`, `/paciente`, `/guias`):

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTPS} off
  RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

---

## 6. Organização Offline-First vs. Online e Resolução de Conflitos

### 6.1. Separação em Três Camadas

| Camada | Armazenamento | Conteúdo / Responsabilidade | Disponibilidade Offline |
| :--- | :--- | :--- | :--- |
| **1. App Shell e Conteúdo Educativo** | **Cache API** (Service Worker / Workbox) | HTML, CSS, JS, ícones, guia ilustrado de autocoleta DNA-HPV, marcos da Rede Alyne, cartão de sinais de alerta, aviso clínico obrigatório e telefones úteis (SAMU 192). | **100% offline** após o primeiro acesso. |
| **2. Dados da Microárea e Fila de Ações** | **IndexedDB** (`Dexie.js`) | Tabela `busca_ativa_cache` (espelho da fila do dia da microárea do ACS) e tabela `sync_queue` (outbox com visitas/contatos registrados sem rede). | **Leitura e escrita offline**; sincroniza ao voltar a conexão. |
| **3. Base Oficial e Gestão** | **Supabase** (PostgreSQL + Auth) | Base central da `UBS Modelo`, autenticação inicial da equipe, histórico consolidado de visitas e visão agregada da gestora. | **Somente online** (recebe os eventos da `sync_queue` na reconexão). |

### 6.2. Fluxo de Sincronização (Outbox Pattern)
1. **Carga inicial na UBS (Online):** após o login do ACS, o app busca no Supabase apenas os registros da sua microárea (`microarea_id`) e grava/atualiza o espelho local no `IndexedDB` (`busca_ativa_cache`).
2. **Operação em campo (Offline):** o app monitora `navigator.onLine` e eventos `online`/`offline`, exibindo um selo discreto no topo (`Online` / `Modo offline`). Quando o ACS registra um contato ou visita offline:
   - Atualiza otimisticamente o registro na tela e em `busca_ativa_cache`;
   - Insere um novo evento na `sync_queue` com `event_id` (UUID v4), `codigo_paciente`, `id_agente`, `novo_status`, `observacao_curta`, `created_at_device` e `sincronizado: false`;
   - Exibe badge de pendência (ex.: `"2 registros aguardando sincronização"`).
3. **Reconexão (Online):** ao detectar `window.addEventListener('online')` — ou quando o usuário aciona o botão manual `"Sincronizar agora"` — o serviço percorre a `sync_queue`, envia cada evento ao Supabase (idempotente via `event_id` único), marca como sincronizado e recarrega o estado atualizado da microárea.

### 6.3. Prevenção e Resolução de Conflitos entre Agentes (ACS)
1. **Segregação territorial por microárea (regra real do SUS):** na Estratégia Saúde da Família, cada ACS responde por sua própria microárea. O app baixa e exibe offline apenas a microárea atribuída ao agente logado, evitando sobreposição no dia a dia e reduzindo exposição de dados (LGPD).
2. **Modelo Append-Only para visitas:** o app offline **nunca sobrescreve** o histórico inteiro da ficha. Cada visita é enviada como um evento independente na tabela `historico_visitas` com `event_id` (UUID). Caso dois profissionais (ex.: cobertura de férias ou ida espontânea da paciente à UBS enquanto o ACS está na rua) registrem ações no mesmo dia, **nenhum registro é perdido** — ambos permanecem no histórico.
3. **Hierarquia de precedência de status:** ao consolidar o status atual na tabela `busca_ativa`, aplica-se a ordem de progressão clínica:
   - `Atendimento concluído` (nível 4) prevalece sobre `Contato realizado` (nível 3), que prevalece sobre `Tentativa sem sucesso` (nível 2), que prevalece sobre `Pendente` (nível 1).
   - Em caso de empate no mesmo nível, prevalece o evento com `created_at_device` mais recente.

---

## 7. Autenticação, Perfis de Acesso e Segurança (RLS)

| Perfil | Autenticação no MVP | Visão de Produção (SUS) | Comportamento Offline |
| :--- | :--- | :--- | :--- |
| **ACS / Enfermeira UBS** | **Login e senha** via **Supabase Auth** (e-mail fictício + senha), com `role` (`acs` ou `gestora`) e `microarea_id`. | Login institucional integrado ao cadastro da Secretaria de Saúde / e-SUS. | Faz login online na UBS; sessão JWT persistida localmente mantém o painel acessível offline até reconectar. |
| **Paciente — Guias Gerais** | **Acesso livre (sem login)** direto na tela inicial. | Acesso livre para eliminar barreiras de informação. | **100% offline** via Cache API. |
| **Paciente — Jornada Pessoal** | **Código anônimo + PIN curto fictício** (ex.: `PAC-042` + `1234`) ou atalho rápido de demonstração. | Integração com **Login Gov.br** (padrão Meu SUS Digital) ou código temporário (OTP) enviado pela UBS. | Consulta a última linha do tempo salva em cache local; atualiza ao reconectar. |

**Políticas de RLS (Row Level Security) no Supabase:**
- Usuários com `role = 'acs'` só podem ler e inserir eventos para registros da própria `microarea_id`.
- Usuários com `role = 'gestora'` podem ler indicadores e registros agregados de todas as microáreas da `UBS Modelo`.
- A consulta da Área da Paciente utiliza função RPC segura ou consulta restrita por `codigo_paciente` + `pin_demo`, expondo apenas os campos não sensíveis da jornada fictícia.

---

## 8. Especificação das Telas do MVP (Mobile-First)

Todas as telas devem priorizar navegação com uma mão (barra inferior ou topo limpo), botões grandes (mínimo `44px` de altura), linguagem acolhedora em português do Brasil e indicador visual permanente de status de conexão (`Online` / `Offline` / `Sincronizando`).

### Tela 1 — Início e Seleção de Perfil (`/`)
- Apresentação direta do **Elo Cuidado** com 3 entradas claras:
  1. **Sou da Equipe UBS / ACS** (abre login por e-mail e senha via Supabase Auth, com botão opcional "Preencher credenciais de demonstração" para agilizar o pitch).
  2. **Sou Paciente — Ver minha jornada** (acesso por código fictício + PIN curto, ex.: `PAC-042` / `1234`, com atalho de demonstração).
  3. **Guias de Saúde da Mulher (Acesso Livre / Offline)** (abre diretamente os conteúdos educativos sem exigir login).
- Rodapé discreto indicando: `"Protótipo demonstrativo com dados 100% fictícios. Este aplicativo não realiza diagnóstico e não substitui um profissional de saúde."`

### Tela 2 — Dashboard de Prioridades da UBS (`/ubs`)
- Cards de resumo numérico: total de pendências por linha de cuidado (`DNA-HPV`, `Pré-Natal`, `Puerpério`) e contagem por prioridade (`Alta`, `Atenção`, `Em dia`).
- Filtros rápidos por linha de cuidado, status de busca ativa e (para `gestora`) por microárea.
- Barra de status da rede com botão `"Sincronizar agora"` e contador de registros pendentes na `sync_queue`.

### Tela 3 — Fila de Busca Ativa do ACS em Campo (`/acs`)
- Lista de cartões mobile-first dos registros fictícios da microárea logada (ex.: `PAC-001`, `Faixa 25–34 anos`, `Microárea 01`).
- Cada cartão mostra: **Linha de cuidado**, **Badge de prioridade**, **Motivo objetivo do alerta** (ex.: `"Puerpério: dia 5 de 7 sem visita registrada"` ou `"Pré-natal: 11ª semana sem 1ª consulta"`), e **Status atual**.
- Ações no cartão:
  - **Registrar visita/contato** (funciona 100% offline; grava em `sync_queue` com seleção de resultado: `Contato realizado`, `Tentativa sem sucesso`, `Atendimento concluído` + observação curta sem dados sensíveis).
  - **Enviar lembrete (Simulador)** (abre o modal da Tela 4).
  - **Ver histórico** (lista cronológica append-only dos eventos daquele código fictício).

### Tela 4 — Simulador de Lembrete (Modal ou `/lembrete`)
- Permite ao profissional selecionar um modelo de mensagem educativa pronta (ex.: convite para teste DNA-HPV / autocoleta, lembrete de consulta de pré-natal ou aviso de visita puerperal).
- Exibe prévia instantânea no formato de mensagem de celular direcionada ao código fictício (`PAC-042`), contendo data/local fictício (`UBS Modelo Centro`), preparo simples e link para a Área da Paciente.
- Registra o evento na tabela `lembretes_simulados` (ou fila offline) sem depender de API paga do WhatsApp.

### Tela 5 — Área da Paciente e Guias Educativos (`/paciente` e `/guias`)
- **Linha do tempo do cuidado (quando autenticada por código fictício):** progresso visual claro (ex.: `"4 de 7 consultas de pré-natal concluídas"` ou `"Rastreamento DNA-HPV: janela aberta"`), próxima etapa prevista e status de acompanhamento.
- **Guias Educativos Offline (acesso livre):**
  - Passo a passo visual e simples sobre o teste **DNA-HPV** e a **autocoleta**;
  - Resumo dos marcos da **Rede Alyne** (captação até 12ª semana, 7 consultas, visita até o 7º dia do puerpério);
  - **Cartão de Sinais de Alerta** (ex.: dor de cabeça forte, visão turva, inchaço súbito, sangramento, febre ou redução dos movimentos fetais) com **aviso destacado obrigatório**: *"Estas informações são apenas educativas, não realizam diagnóstico e não substituem a avaliação de um profissional de saúde. Em caso de sinais de alerta, procure imediatamente uma UBS, maternidade, UPA ou ligue para o SAMU (192)."*

---

## 9. Modelo de Dados (Supabase + IndexedDB)

### 9.1. Tabelas no Supabase (PostgreSQL)

1. **`perfis_equipe`**
   - `id` (UUID, PK, referência a `auth.users.id`)
   - `codigo_agente` (TEXT, ex.: `ACS-01`, `ENF-01`)
   - `role` (TEXT: `'acs'` | `'gestora'`)
   - `microarea_id` (TEXT, ex.: `'MICRO-01'`, `'MICRO-02'`, ou `'TODAS'` para gestora)
   - `ubs_nome` (TEXT, padrão `'UBS Modelo Centro'`)

2. **`busca_ativa`**
   - `id` (UUID, PK)
   - `codigo_paciente` (TEXT UNIQUE, ex.: `'PAC-001'`)
   - `pin_demo` (TEXT, ex.: `'1234'` — apenas para demonstração fictícia)
   - `faixa_etaria` (TEXT, ex.: `'25-34'`)
   - `microarea_id` (TEXT, ex.: `'MICRO-01'`)
   - `linha_cuidado` (TEXT: `'DNA-HPV'` | `'Pre-Natal'` | `'Puerperio'`)
   - `indicador_janela` (TEXT, ex.: `'Puerperio: dia 5 de 7 sem visita'`)
   - `etapa_atual` (TEXT, ex.: `'4 de 7 consultas registradas'`)
   - `prioridade` (TEXT: `'Alta'` | `'Media'` | `'Em dia'`)
   - `status_busca_ativa` (TEXT: `'Pendente'` | `'Tentativa sem sucesso'` | `'Contato realizado'` | `'Atendimento concluido'`)
   - `updated_at` (TIMESTAMPTZ)

3. **`historico_visitas`** (Append-Only — chave para evitar conflitos offline)
   - `event_id` (UUID, PK — gerado no dispositivo do ACS para garantir idempotência)
   - `codigo_paciente` (TEXT, FK → `busca_ativa.codigo_paciente`)
   - `microarea_id` (TEXT)
   - `codigo_agente` (TEXT)
   - `novo_status` (TEXT)
   - `observacao_curta` (TEXT — sem dados pessoais reais)
   - `origem_offline` (BOOLEAN)
   - `created_at_device` (TIMESTAMPTZ)
   - `synced_at` (TIMESTAMPTZ, padrão `now()`)

4. **`lembretes_simulados`**
   - `id` (UUID, PK)
   - `codigo_paciente` (TEXT, FK → `busca_ativa.codigo_paciente`)
   - `tipo_mensagem` (TEXT)
   - `conteudo_previa` (TEXT)
   - `created_at` (TIMESTAMPTZ)

### 9.2. Tabelas Locais no IndexedDB (`Dexie.js`)
- `busca_ativa_cache`: chave primária `codigo_paciente`, espelhando os campos de `busca_ativa` da microárea logada.
- `historico_cache`: chave primária `event_id`, guardando o histórico recente para consulta offline.
- `sync_queue`: chave primária `event_id`, com `payload`, `sincronizado` (`0` ou `1`) e `tentativas` (inteiro).

### 9.3. Seed Fictício Obrigatório
Popular o Supabase inicialmente com **12 a 15 registros 100% fictícios** (`PAC-001` a `PAC-015`) distribuídos entre:
- Pelo menos **2 microáreas** (`MICRO-01` e `MICRO-02`) para demonstrar o isolamento por ACS;
- As **3 linhas de cuidado** (`DNA-HPV`, `Pre-Natal`, `Puerperio`);
- Os **3 níveis de prioridade** (`Alta`, `Media`, `Em dia`);
- Pelo menos 2 usuários de demonstração no Supabase Auth (`acs1@elo-demo.local` na `MICRO-01` e `gestora@elo-demo.local` com visão da `UBS Modelo Centro`).

---

## 10. Checklist de Entrega, Deploy e Demonstração no Pitch

### Variáveis de Ambiente (`.env` local para build)
- `VITE_SUPABASE_URL` — URL do projeto Supabase.
- `VITE_SUPABASE_ANON_KEY` — Chave pública `anon` do Supabase (protegida por RLS).

### Critérios de Aceite do MVP
- [ ] Instalável como PWA no celular (manifest + ícones + Service Worker registrados em HTTPS).
- [ ] Funciona em **modo avião / offline** no celular: abre guias educativos, exibe a lista da microárea em cache, permite registrar visita offline e exibe o badge de pendência de sincronização.
- [ ] Ao religar a internet, sincroniza automaticamente os eventos da `sync_queue` com o Supabase sem duplicar (`event_id` único) e sem sobrescrever eventos de outros profissionais.
- [ ] Login funcional por microárea via Supabase Auth + RLS ativo.
- [ ] Zero dados pessoais reais em todo o código, banco de dados e interface.
- [ ] Aviso clínico explícito ("não realiza diagnóstico e não substitui um profissional de saúde") visível na Área da Paciente e em qualquer conteúdo com sinais de alerta.
- [ ] Publicado na **HostGator Plano P** sob domínio gratuito com HTTPS ativo e `.htaccess` configurado.
