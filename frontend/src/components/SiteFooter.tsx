export function SiteFooter() {
  return (
    <footer className="site">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <div className="brand">
              <div className="mark" style={{ borderColor: "#8C96AE", color: "#F6F2E8" }}>P</div>
              <div>
                <div className="name" style={{ color: "#F6F2E8" }}>Agente Perito</div>
                <div className="sub">Voxta CodeLabs</div>
              </div>
            </div>
          </div>
          <div>
            <div style={{ color: "#F6F2E8", marginBottom: 10, fontWeight: 600 }}>Plataforma</div>
            <a href="/base-de-conhecimento" style={{ display: "block", marginBottom: 6 }}>Base de Conhecimento</a>
            <a href="/planos" style={{ display: "block", marginBottom: 6 }}>Planos</a>
            <a href="/contato" style={{ display: "block" }}>Contato</a>
          </div>
          <div>
            <div style={{ color: "#F6F2E8", marginBottom: 10, fontWeight: 600 }}>Cobertura</div>
            <div style={{ marginBottom: 6 }}>Atendimento em âmbito nacional</div>
            <div>Metodologia PJe-Calc</div>
          </div>
        </div>
        <div className="disclaimer">
          Agente Perito é uma ferramenta de apoio técnico da Voxta CodeLabs. As respostas e cálculos
          gerados não constituem aconselhamento jurídico e devem ser validados por profissional
          habilitado antes de qualquer uso processual. © {new Date().getFullYear()} Voxta CodeLabs.
        </div>
      </div>
    </footer>
  );
}
