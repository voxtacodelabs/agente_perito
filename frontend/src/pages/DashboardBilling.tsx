import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { trpc, withAutoRefresh } from "../lib/trpc";
import { useAuth } from "../context/AuthContext";

interface SubscriptionInfo {
  plan: "free" | "pro" | "enterprise";
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export function DashboardBilling() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);

  useEffect(() => {
    withAutoRefresh(() => trpc.billing.getSubscription.query()).then((s) => setSub(s as SubscriptionInfo));
  }, []);

  async function openPortal() {
    setLoadingPortal(true);
    try {
      const { url } = await withAutoRefresh(() => trpc.billing.createPortalSession.mutate());
      window.location.href = url;
    } catch {
      setLoadingPortal(false);
      alert("Nenhuma assinatura ativa encontrada para gerenciar.");
    }
  }

  return (
    <div>
      <div className="section-head" style={{ marginBottom: 24 }}>
        <div className="eyebrow">Sua conta</div>
        <h2>Minha assinatura</h2>
      </div>

      <div className="auth-card" style={{ maxWidth: 480 }}>
        <p className="sub" style={{ marginBottom: 4 }}>Plano atual</p>
        <h2 style={{ textTransform: "capitalize" }}>{user?.plan ?? sub?.plan ?? "free"}</h2>
        {sub?.currentPeriodEnd && (
          <p className="sub">
            Renova em {new Date(sub.currentPeriodEnd).toLocaleDateString("pt-BR")}
            {sub.cancelAtPeriodEnd ? " (cancelamento agendado)" : ""}
          </p>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
          {(user?.plan ?? "free") === "free" ? (
            <button className="btn brass" onClick={() => navigate("/planos")}>Fazer upgrade</button>
          ) : (
            <button className="btn" onClick={openPortal} disabled={loadingPortal}>
              {loadingPortal ? <span className="spinner" /> : "Gerenciar assinatura"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
