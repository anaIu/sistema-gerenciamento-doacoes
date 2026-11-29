# Sistema Interno de Gerenciamento de Doações (DoeGestão)

Sistema web interno para instituições gerenciarem doadores, doações, usuários e movimentações de estoque. Projeto acadêmico da **FAG - Centro Universitário Assis Gurgacz**.

## Funcionalidades

- Cadastro de organizações e usuários, autenticação e controle de acesso.
- Dashboard com indicadores da organização autenticada.
- Cadastro, edição e consulta de doadores e doações.
- Formulário de doação adaptado para dinheiro ou itens físicos.
- Pesquisa de doações por doador, filtro por tipo e contador de resultados.
- Registro de saídas de estoque, pesquisa por destino e filtro por categoria.
- Histórico de movimentações e gerenciamento de usuários.
- Perfil com dados pessoais e institucionais separados; CPF oculto na interface e preservado na atualização.
- Tela de login ampliada e responsiva, com redirecionamento para login após cadastro.
- Confirmação antes de salvar alterações no perfil e tratamento de sessão expirada.

## Tecnologias

- **Backend:** Node.js + Express (CommonJS)
- **Banco:** PostgreSQL (via `pg` com `Pool`; suporte a Supabase)
- **Frontend:** HTML + CSS + JavaScript vanilla
- **Autenticação:** JWT (`jsonwebtoken`) + `bcryptjs` (salt rounds = 10)
- **Segurança:** `helmet` (CSP), `cors`, `express-rate-limit`, honeypot anti-bot
- **Qualidade:** Jest + Supertest (testes unitários e de API), Playwright (interface e E2E), GitHub Actions (CI)

## Estrutura do Projeto

```
sistema-gerenciamento-doacoes/
├── server.js              # Inicia o servidor (lê app.js)
├── app.js                 # Configura Express, helmet, cors, JSON, estáticos e rotas
├── database/              # connection, schema.sql, migration-org.sql, setup.js, seed.js
├── models/                # Queries SQL (7 arquivos)
├── controllers/           # Lógica de negócio (7 arquivos)
├── routes/                # Endpoints REST (9 arquivos)
├── middleware/            # auth, autorizacao, honeypot, rateLimit
├── utils/                 # validacoes.js (e-mail, senha, CPF, CNPJ)
├── public/                # Frontend (10 páginas HTML + css + js)
├── __tests__/             # Testes unitários, de API e de frontend (Jest)
├── e2e/                   # Testes E2E com banco de teste e cleanup
├── e2e-ui/                # Testes de interface com API simulada
├── playwright.config.js   # Configuração E2E com banco
├── playwright.ui.config.js # Configuração independente de interface
├── .github/workflows/     # CI, testes de PR e deploy
├── PROEX/                 # Documentação acadêmica (gitignored)
├── .env.example           # Exemplo de variáveis de ambiente
└── package.json
```

## Executando localmente

Pré-requisitos: **Node.js 22+**, npm e PostgreSQL (local ou Supabase).

1. Instale as dependências:

```bash
npm ci
```

2. Se ainda não existir um arquivo `.env`, copie `.env.example` para `.env` e preencha as variáveis com as credenciais do seu ambiente. Não substitua um `.env` existente sem necessidade.

| Variável | Finalidade |
|---|---|
| `DATABASE_URL` | String de conexão PostgreSQL |
| `JWT_SECRET` | Segredo exclusivo e forte para assinatura dos tokens |
| `PORT` | Porta do servidor (3000 por padrão) |
| `NODE_ENV` | Ambiente de execução |
| `ALLOWED_ORIGINS` | Origens autorizadas pelo CORS |

O segredo JWT de produção deve conter ao menos 32 caracteres e não utilizar valores previsíveis. Nunca versionar o `.env` ou divulgar credenciais.

3. **Somente em um banco novo e autorizado**, execute `npm run db:setup` para aplicar o schema e o seed inicial. Configure previamente as variáveis `ADMIN_*` com dados e senha seguros. Não execute a configuração nem rotinas de limpeza em bancos compartilhados ou de produção sem autorização e revisão.

4. Inicie o servidor:

```bash
npm start
```

Acesse <http://localhost:3000>.

No Windows, caso o PowerShell bloqueie o script do npm, utilize `npm.cmd` e `npx.cmd` no lugar de `npm` e `npx`.

## Testes

### Jest — testes unitários, de API e de frontend

```bash
npm test -- --runInBand
npm run test:coverage
npm run test:seguranca
```

### Playwright — testes de interface sem banco real

Instale o navegador uma vez:

```bash
npx playwright install chromium
```

Mantenha o servidor local rodando em um terminal (`npm start`). Em outro terminal:

```bash
npx playwright test --config=playwright.ui.config.js
```

Essa configuração não executa o setup ou a limpeza do banco. Os testes de páginas autenticadas utilizam respostas simuladas da API para verificar a interface e os filtros, sem validar a autenticação ou a persistência reais.

### Playwright — testes E2E com integração real

```bash
npm run test:e2e
```

**Atenção:** execute apenas em um banco de testes isolado e descartável. A configuração padrão pode executar `db:setup` ao iniciar o servidor de testes e utiliza `e2e/cleanup.js` como `globalTeardown`. Os testes criam dados com marcadores próprios, posteriormente removidos. O comando `npm run test:e2e:cleanup` também altera o banco e não deve ser executado no ambiente compartilhado ou de produção.

### Resultados locais — 28/11/2026

| Suíte | Resultado |
|---|---|
| Jest | 229 de 229 testes aprovados (26 suítes) |
| Playwright — interface | 15 de 15 testes aprovados |
| Playwright — integração com banco | 17 testes existentes; execução local pendente |

Total local registrado: **244 testes aprovados**. Conexao com o Supabase e principais funcionalidades validadas manualmente. Cobertura de linhas de 91,79% na ultima medicao do Jest. Publicacao final pendente.

## CI/CD

- `ci.yml`: executa testes Jest e E2E em PostgreSQL efêmero nos pushes para `main` e `develop` e PRs para `main`. Também inclui verificação de segredos com Gitleaks. O relatório E2E é publicado como artefato.
- `pr-testes.yml`: executa testes de segurança e a suíte com cobertura nas PRs para `main` e `develop`.
- `deploy.yml`: define validações e fluxo de deploy associado à branch `main`.

O PostgreSQL do CI é separado do Supabase compartilhado. Consulte a aba Actions do GitHub para verificar os resultados da revisão atual. A configuração de publicação e as credenciais do ambiente de produção devem ser verificadas antes da entrega final.

## Endpoints

Todas as rotas de dados exigem o header `Authorization: Bearer <token>` (token obtido em `/login` ou `/registro`, válido por 1h). Perfis: `Administrador` e `Funcionario`.

| Método | Rota | Acesso | Descrição / corpo |
|--------|------|--------|-------------------|
| `POST` | `/login` | Público (rate limit: 10/15min) | `{ email, senha }` → `{ token, usuario }` |
| `POST` | `/registro` | Público (honeypot + rate limit: 5/15min) | `{ nome_organizacao, cnpj, nome, email, cpf, telefone, senha, confirmar_senha }` → `{ mensagem, token, usuario }` |
| `GET` | `/perfil` | Autenticado | Dados do usuário logado + organização |
| `PUT` | `/perfil` | Autenticado | `{ nome, email, cpf, telefone }` (CPF preservado internamente pela interface) |
| `GET` | `/usuarios` | Autenticado | Lista usuários da organização |
| `POST` | `/usuarios` | Admin | `{ nome, email, senha, perfil }` |
| `PUT` | `/usuarios/:id` | Admin | `{ nome, email, senha?, perfil }` |
| `PATCH` | `/usuarios/:id/ativo` | Admin | `{ ativo }` (ativa/desativa usuário) |
| `DELETE` | `/usuarios/:id` | Admin | Exclui usuário (protege a própria conta e registros vinculados) |
| `GET` | `/doadores` | Autenticado | Lista doadores |
| `POST` | `/doadores` | Autenticado | `{ nome, telefone, email, observacao }` |
| `PUT` | `/doadores/:id` | Autenticado | `{ nome, telefone, email, observacao }` |
| `DELETE` | `/doadores/:id` | Autenticado | Exclui (bloqueado se houver doações vinculadas) |
| `GET` | `/doacoes` | Autenticado | Lista doações (com nomes do doador e usuário) |
| `POST` | `/doacoes` | Autenticado | `{ tipo, quantidade, valor, data_doacao, observacao, id_doador }` |
| `PUT` | `/doacoes/:id` | Autenticado | `{ tipo, quantidade, valor, observacao, id_doador }` |
| `DELETE` | `/doacoes/:id` | Autenticado | Exclui (bloqueado se houver movimentações vinculadas) |
| `GET` | `/estoque` | Autenticado | Lista movimentações do estoque |
| `POST` | `/estoque/saida` | Autenticado | `{ quantidade, destino, observacao, id_doacao }` |
| `GET` | `/historico` | Autenticado | Histórico de movimentações (mais recentes primeiro) |
| `GET` | `/auditoria` | Admin | Consulta de registros de auditoria |
| `GET` | `/dashboard` | Autenticado | Resumo: `{ usuarios, doadores, doacoes, saldoEstoque, totalDinheiro, movimentacoes }` |

Formato de respostas: sucesso em lista retorna array; cadastros retornam `201` com mensagem e dados do recurso, conforme a rota; autenticação ausente/vencida retorna `401`; perfil sem permissão `403`; validação `400`; erro interno `500`.

## Segurança

- Senhas com `bcryptjs` (10 rounds), nunca armazenadas em texto puro.
- JWT assinado com `JWT_SECRET`, expiração de 1h, payload `{ id, perfil, id_organizacao }`.
- Queries SQL **parametrizadas** (`$1`, `$2`, ...) contra injeção.
- `helmet` com CSP (`script-src 'self'`; `script-src-attr 'none'`, bloqueando eventos inline).
- Isolamento dos dados por organização e autoria dos registros associada ao usuário autenticado.
- Controle de CORS por configuração de origens permitidas.
- Validação das variáveis obrigatórias na inicialização.
- Rate limit de login (10/15min) e registro (5/15min) por IP; honeypot no registro.
- Validação de e-mail, senha (mín. 8 caracteres), CPF e CNPJ no backend (`utils/validacoes.js`).
- Regras de negócio aplicadas: dinheiro exige `valor`; itens exigem `quantidade`; exclusões bloqueadas quando há registro vinculado (FK).

## Regras de Negócio

1. Apenas usuários internos acessam o sistema (doador não tem acesso direto).
2. Toda doação possui data, tipo e quantidade **ou** valor.
3. Doação de dinheiro exige valor; doação de item físico exige quantidade.
4. Saída de itens não ultrapassa a quantidade disponível.
5. Histórico de doações e movimentações mantido para consulta.
6. Exclusão de registros importantes requer confirmação e é bloqueada se houver vínculos.

## Autores

- Ana Flávia Lunedo
- Isabela Carbonera Branco
