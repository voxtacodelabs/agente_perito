import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { TRPCClientError } from "@trpc/client";
import { useAuth } from "../context/AuthContext";

export function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signup(name, email, password);
      navigate("/dashboard/chat");
    } catch (err) {
      if (err instanceof TRPCClientError && err.data?.code === "CONFLICT") {
        setError("Este e-mail já está cadastrado. Tente entrar.");
      } else {
        setError("Não foi possível criar sua conta. Verifique os dados e tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Criar conta</h2>
        <p className="sub">Comece grátis: 15 mensagens de IA e 20 cálculos por mês.</p>
        {error && <div className="form-error">{error}</div>}
        <div className="field">
          <label htmlFor="name">Nome completo</label>
          <input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="hint">Mínimo de 8 caracteres.</div>
        </div>
        <button className="btn brass block" type="submit" disabled={loading}>
          {loading ? <span className="spinner" /> : "Criar conta gratuita"}
        </button>
        <p className="form-note">
          Já tem conta? <Link to="/login" style={{ color: "var(--brass)" }}>Entrar</Link>
        </p>
      </form>
    </div>
  );
}
