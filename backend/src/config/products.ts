/**
 * Subscription tiers. Stripe price IDs come from environment variables so the
 * same code works against test and live Stripe accounts without edits.
 */
export const PLANS = {
  free: {
    name: "Gratuito",
    priceId: null,
    priceBRL: 0,
    limits: {
      chatMessagesPerMonth: 15,
      calculationsPerMonth: 20,
    },
    features: [
      "Calculadora com limite mensal",
      "15 mensagens no Perito IA / mês",
      "Base de Conhecimento completa",
    ],
  },
  pro: {
    name: "Pro",
    priceId: process.env.STRIPE_PRICE_PRO ?? "price_pro_placeholder",
    priceBRL: 97,
    limits: {
      chatMessagesPerMonth: Infinity,
      calculationsPerMonth: Infinity,
    },
    features: [
      "Calculadora ilimitada",
      "Perito IA ilimitado",
      "Histórico de casos e exportação",
      "Suporte prioritário por e-mail",
    ],
  },
  enterprise: {
    name: "Enterprise",
    priceId: process.env.STRIPE_PRICE_ENTERPRISE ?? "price_enterprise_placeholder",
    priceBRL: 497,
    limits: {
      chatMessagesPerMonth: Infinity,
      calculationsPerMonth: Infinity,
    },
    features: [
      "Tudo do plano Pro",
      "Múltiplos usuários (equipe/escritório)",
      "Acesso via API",
      "Onboarding e SLA dedicados",
    ],
  },
} as const;

export type PlanId = keyof typeof PLANS;
