# Agente Perito — Voxta CodeLabs

Plataforma de perícia de cálculos trabalhistas com cobertura nacional:
calculadora de verbas, base de conhecimento e um "Perito IA" com chat
fundamentado em legislação. Monorepo com backend real (API) e frontend (SPA).

```
agente-perito/
  backend/    # Node + Express + tRPC + Drizzle (MySQL) + Stripe + Anthropic
  frontend/   # React + Vite + TypeScript, consumindo a API via @trpc/client
```

Cada pasta tem seu próprio `README.md`/`.env.example` com detalhes. Resumo:

## Rodando localmente

```bash
# 1) Backend
cd backend
cp .env.example .env      # preencha DATABASE_URL, JWT_SECRET, ANTHROPIC_API_KEY, Stripe
npm install
npm run db:push
npm run dev                # http://localhost:4000

# 2) Frontend (em outro terminal)
cd frontend
cp .env.example .env       # VITE_API_URL=http://localhost:4000/trpc
npm install
npm run dev                 # http://localhost:5173
```

## O que já funciona ponta a ponta

- **Cadastro/login** com JWT + refresh token rotativo.
- **Perito IA**: conversas e mensagens persistidas por usuário; o modelo é
  chamado no servidor (a chave da Anthropic nunca chega ao navegador).
- **Calculadora**: as 9 verbas trabalhistas, com preview instantâneo no
  cliente e gravação do resultado no histórico via API.
- **Planos**: Checkout e Billing Portal do Stripe; o estado da assinatura é
  sincronizado por webhook e reflete nos limites de uso (plano Gratuito:
  15 mensagens de IA e 20 cálculos por mês).
- **Base de Conhecimento** e **Contato** públicos, sem necessidade de login.

## Qualidade

- Backend: `npm run typecheck` (limpo) e `npm test` (20/20 testes Vitest).
- Frontend: `npx tsc -b` (limpo) e `npm run build` (build de produção verificado).

## Deploy

- **Backend**: qualquer host Node (Railway, Render, Fly.io) + MySQL gerenciado
  (PlanetScale, RDS, Railway). Configure o webhook do Stripe apontando para
  `/webhooks/stripe` no domínio de produção.
- **Frontend**: qualquer host estático (Vercel, Netlify, Cloudflare Pages).
  Defina `VITE_API_URL` para a URL pública da API em produção.

## Licença / uso interno

Projeto proprietário da Voxta CodeLabs.
