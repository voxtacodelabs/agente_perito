import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function PublicHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="site">
      <div className="wrap nav">
        <NavLink to="/" className="brand">
          <div className="mark">P</div>
          <div>
            <div className="name">Agente Perito</div>
            <div className="sub">Voxta CodeLabs</div>
          </div>
        </NavLink>
        <nav className="links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Início</NavLink>
          <NavLink to="/base-de-conhecimento" className={({ isActive }) => (isActive ? "active" : "")}>Base de Conhecimento</NavLink>
          <NavLink to="/planos" className={({ isActive }) => (isActive ? "active" : "")}>Planos</NavLink>
          <NavLink to="/contato" className={({ isActive }) => (isActive ? "active" : "")}>Contato</NavLink>
        </nav>
        {user ? (
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn ghost" onClick={() => navigate("/dashboard/chat")}>Painel</button>
            <button className="btn" onClick={() => logout().then(() => navigate("/"))}>Sair</button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn ghost" onClick={() => navigate("/login")}>Entrar</button>
            <button className="btn brass" onClick={() => navigate("/cadastro")}>Criar conta</button>
          </div>
        )}
      </div>
    </header>
  );
}
