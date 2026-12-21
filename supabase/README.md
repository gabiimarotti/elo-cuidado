# Backend Elo Cuidado

As migrações em `migrations/` criam a base de demonstração e 15 registros fictícios, com 8 pacientes em `MICRO-01` e 7 em `MICRO-02`. A tabela `busca_ativa` armazena apenas o hash bcrypt do PIN demonstrativo. A equipe deve solicitar colunas permitidas explicitamente ao usar a Data API.

## Contas da equipe

Após vincular o projeto de demonstração e aplicar as migrações, execute na raiz do projeto, com o CLI autenticado e `.env.local` configurado:

```sh
npx supabase projects api-keys --remote --reveal --output-format json | node scripts/seed-demo.mjs
```

O script usa a chave administrativa em memória, cria ou reaproveita as contas e guarda somente as senhas fictícias em `.env.demo.local`, que é ignorado pelo Git.

| Conta | Perfil | Microárea |
|---|---|---|
| `acs1@elo-demo.local` | ACS | MICRO-01 |
| `acs2@elo-demo.local` | ACS | MICRO-02 |
| `gestora@elo-demo.local` | Gestora | TODAS |

A paciente demonstrativa `PAC-001` pode acessar sua jornada com o PIN fictício `1234`. O PIN curto é exclusivo deste MVP de dados sintéticos e exigiria autenticação mais robusta para uso real.

## Operações

- `registrar_visita`: grava uma visita append-only e consolida o status com precedência, dentro da mesma transação. O identificador do evento permite repetição idempotente; agente e microárea são derivados da sessão.
- `registrar_lembrete`: registra a simulação local de mensagem com identificador idempotente.
- `jornada_paciente`: valida código/PIN e retorna apenas os campos permitidos da jornada.

Os testes em `tests/backend.sql` alteram exclusivamente dados fictícios dentro de uma transação que é revertida. `npm run test:backend` também valida os logins reais e a autorização via Data API.

Documentação oficial: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e [migrações](https://supabase.com/docs/guides/local-development/cli-workflows).
