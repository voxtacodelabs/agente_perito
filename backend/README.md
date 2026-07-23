# Agente Perito — Backend

API real (Node + Express + tRPC + Drizzle ORM/MySQL) para a plataforma Agente
Perito, da Voxta CodeLabs. Substitui a versão estática por um serviço com
usuários, sessões pagas, histórico persistente de chat/cálculos e cobrança via
Stripe.

## Stack

| Camada          | Escolha                                   | Por quê |
|-----------------|--------------------------------------------|---------|
| API             | Express + tRPC v11                        | Tipagem ponta-a-ponta com o frontend, sem gerar/manter contratos REST/OpenAPI à mão |
| Banco de dados  | MySQL 8 + Drizzle ORM                     | Migrations versionadas, schema tipado, funciona em PlanetScale/RDS/Railway |
| Autenticação    | JWT (access curto) + refresh token opaco   | Sem dependência de provedor externo; fácil de trocar por OAuth depois |
| IA              | Anthropic Messages API (Claude Sonnet)     | Chamada server-side — a chave de API nunca chega ao navegador |
| Pagamentos      | Stripe Checkout + Billing Portal + Webhooks | Padrão de mercado para SaaS por assinatura |
| Testes          | Vitest                                    | Rápido, mesma toolchain do TypeScript |

## Estrutura

```
src/
  db/
    schema.ts        # todas as tabelas (Drizzle)
    client.ts         # pool de conexão MySQL
  services/
    auth.ts            # hashing de senha, JWT, refresh tokens
    llm.ts              # chamada ao Claude com o prompt de sistema do Perito
    calculator.ts        # fórmulas puras de cada verba (testáveis isoladamente)
    stripe.ts             # checkout, portal, verificação/aplicação de webhooks
    notifications.ts       # avisos ao proprietário (novo usuário, nova consulta, contato)
  config/
    products.ts            # planos Free / Pro / Enterprise e seus limites
  trpc/
    trpc.ts                 # contexto, protectedProcedure, limite mensal por plano
    routers/
      auth.ts                # signup, login, refresh, logout, me
      chat.ts                 # conversas, mensagens, envio ao Perito IA
      calculator.ts            # cálculo + histórico de verbas
      billing.ts                # checkout/portal Stripe, status da assinatura
      contact.ts                 # formulário público de contato
      _app.ts                     # router raiz
  server.ts                        # bootstrap do Express (webhook Stripe montado com raw body)
tests/
  calculator.test.ts                # 16 testes das fórmulas de verbas
  auth.test.ts                       # hashing de senha e JWT
```

## Modelo de dados (resumo)

- `users` — conta, papel (`user`/`admin`), plano corrente (cache do Stripe).
- `refresh_tokens` — tokens opacos com hash (nunca a senha nem o token puro em texto claro).
- `conversations` / `messages` — histórico do Perito IA, sempre filtrado por `userId` nas queries (ver `assertOwnsConversation` em `chat.ts`).
- `calculations` — cada verba calculada, com os inputs e o resultado, formando o "dossiê" do caso.
- `subscriptions` — espelho local do estado no Stripe; `stripe_events` garante idempotência dos webhooks.
- `usage_counters` — contador mensal (`YYYY-MM`) para aplicar as cotas do plano Gratuito sem consultas extras.
- `contacts` — submissões do formulário público.

## Como rodar localmente

```bash
cp .env.example .env        # preencha DATABASE_URL, JWT_SECRET, ANTHROPIC_API_KEY, chaves Stripe
npm install
npm run db:push              # aplica o schema no banco (uso em dev; use db:generate + migrations em produção)
npm run dev                   # http://localhost:4000
```

Health check: `GET /health` → `{"status":"ok"}`.

Endpoint tRPC: `POST/GET /trpc/:procedure` (ex.: `/trpc/auth.login`).

## Testes e verificação de tipos

```bash
npm run typecheck   # tsc --noEmit — já validado, sem erros
npm test             # vitest — 20/20 testes passando
```

## Fluxo de autenticação

1. `auth.signup` / `auth.login` retornam `accessToken` (15 min) e `refreshToken` (30 dias, hash SHA-256 armazenado).
2. O frontend envia `Authorization: Bearer <accessToken>` em cada chamada tRPC.
3. Quando o access token expira, chame `auth.refresh` com o refresh token guardado (ex.: em cookie httpOnly) — o token antigo é revogado e um novo par é emitido (rotação).
4. `auth.logout` revoga todos os refresh tokens do usuário.

## Fluxo de cobrança (Stripe)

1. Frontend chama `billing.createCheckoutSession({ plan: "pro" })` → recebe a URL do Checkout.
2. Ao concluir o pagamento, o Stripe envia `checkout.session.completed` para `POST /webhooks/stripe`.
3. `applyWebhookEvent` grava a assinatura, atualiza `users.plan`/`planStatus`, e a operação é idempotente por `event.id`.
4. `customer.subscription.updated`/`.deleted` mantêm o estado sincronizado (cancelamento, inadimplência).
5. `billing.createPortalSession` abre o Billing Portal para o usuário trocar de cartão ou cancelar.

**Importante:** configure o endpoint do webhook no painel do Stripe apontando para `https://SEU_DOMINIO/webhooks/stripe` e copie o *signing secret* para `STRIPE_WEBHOOK_SECRET`.

## Limites por plano

Definidos em `src/config/products.ts` e aplicados via `withMonthlyLimit(...)` em `trpc.ts`:

- **Gratuito**: 15 mensagens/mês no Perito IA, 20 cálculos/mês.
- **Pro / Enterprise**: ilimitado.

O contador vive em `usage_counters`, reiniciado automaticamente a cada novo mês (`periodKey = YYYY-MM`).

## Segurança — decisões relevantes

- Senhas com `bcrypt` (custo 12); nunca armazenadas em texto claro.
- Refresh tokens armazenados como hash SHA-256; rotação a cada uso.
- Toda query de `conversations`/`messages`/`calculations` é escopada por `userId` — não existe endpoint que retorne dados de outro usuário.
- Webhook do Stripe verificado por assinatura (`stripe.webhooks.constructEvent`) antes de qualquer gravação.
- Chave da Anthropic e segredos do Stripe **apenas no servidor** — nunca expostos ao navegador (diferente do protótipo estático anterior, que chamava a API do navegador).

## Deploy

Qualquer host Node.js (Railway, Render, Fly.io, EC2, etc.) funciona:

```bash
npm run build
npm start        # roda dist/server.js
```

Banco recomendado para começar rápido: PlanetScale ou Railway MySQL. Rode `npm run db:generate` para gerar migrations versionadas antes de ir para produção (em vez de `db:push`, que é apenas para prototipagem).

## Próximos passos sugeridos

1. Frontend (React) consumindo este router via `@trpc/client` — os tipos de `AppRouter` já dão autocomplete ponta-a-ponta.
2. Exportação de PDF do dossiê de cálculos (`calculations` já guarda tudo que é necessário).
3. Papel de "escritório"/equipe (multiusuário) para o plano Enterprise.
4. Rate limiting por IP nas rotas públicas (`auth.signup`, `contact.submit`) para mitigar abuso.
