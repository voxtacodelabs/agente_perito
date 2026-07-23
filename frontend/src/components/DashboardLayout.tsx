import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const PLAN_LABEL: Record<string, string> = {
  free: "Gratuito",
  pro: "Pro",
  enterprise: "Enterprise",
};

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="dash-userbadge">
          <strong>{user?.name}</strong>
          {user?.email}
          <div>
            <span className="plan-pill">{PLAN_LABEL[user?.plan ?? "free"]}</span>
          </div>
        </div>
        <NavLink to="/dashboard/chat" className={({ isActive }) => (isActive ? "active" : "")}>
          Perito IA
        </NavLink>
        <NavLink to="/dashboard/calculadora" className={({ isActive }) => (isActive ? "active" : "")}>
          Calculadora
        </NavLink>
        <NavLink to="/base-de-conhecimento" className={({ isActive }) => (isActive ? "active" : "")}>
          Base de Conhecimento
        </NavLink>
        <NavLink to="/dashboard/planos" className={({ isActive }) => (isActive ? "active" : "")}>
          Minha assinatura
        </NavLink>
      </aside>
      <main className="dash-main">{children}</main>
    </div>
  );
}
