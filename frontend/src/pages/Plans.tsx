import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { trpc, withAutoRefresh } from "../lib/trpc";

export function Plans() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  async function handleSubscribe(plan: "pro" | "enterprise") {
    if (!user) {
      navigate("/cadastro");
      return;
    }
    setLoadingPlan(plan);
    try {
      const { url } = await withAutoRefresh(() => trpc.billing.createCheckoutSession.mutate({ plan }));
      window.location.href = url;
    } catch {
      setLoadingPlan(null);
      alert("Não foi possível iniciar o checkout. Tente novamente em instantes.");
    }
  }

  return (
    <section style={{ paddingTop: 56 }}>
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">Planos</div>
          <h2>Escolha o plano do seu escritório ou operação.</h2>
          <p>Cancele quando quiser. Preços em reais, sem taxa de adesão.</p>
        </div>

        <div className="plans-grid">
          <div className="plan-card">
            <h3>Gratuito</h3>
            <div className="price">R$ 0<small>/mês</small></div>
            <ul>
              <li>20 cálculos de verbas / mês</li>
              <li>15 mensagens no Perito IA / mês</li>
              <li>Base de Conhecimento completa</li>
            </ul>
            <button className="btn ghost block" onClick={() => navigate(user ? "/dashboard/calculadora" : "/cadastro")}>
              {user ? "Continuar no gratuito" : "Começar grátis"}
            </button>
          </div>

          <div className="plan-card featured">
            <h3>Pro</h3>
            <div className="price">R$ 97<small>/mês</small></div>
            <ul>
              <li>Calculadora ilimitada</li>
              <li>Perito IA ilimitado</li>
              <li>Histórico completo de casos</li>
              <li>Suporte prioritário por e-mail</li>
            </ul>
            <button className="btn brass block" disabled={loadingPlan === "pro"} onClick={() => handleSubscribe("pro")}>
              {loadingPlan === "pro" ? <span className="spinner" /> : "Assinar Pro"}
            </button>
          </div>

          <div className="plan-card">
            <h3>Enterprise</h3>
            <div className="price">R$ 497<small>/mês</small></div>
            <ul>
              <li>Tudo do plano Pro</li>
              <li>Múltiplos usuários (equipe/escritório)</li>
              <li>Acesso via API</li>
              <li>Onboarding e SLA dedicados</li>
            </ul>
            <button className="btn ghost block" disabled={loadingPlan === "enterprise"} onClick={() => handleSubscribe("enterprise")}>
              {loadingPlan === "enterprise" ? <span className="spinner" /> : "Assinar Enterprise"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
