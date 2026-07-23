import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const goStart = () => navigate(user ? "/dashboard/calculadora" : "/cadastro");
  const goChat = () => navigate(user ? "/dashboard/chat" : "/cadastro");

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Perícia trabalhista · cobertura nacional</div>
            <h1>
              Cálculos trabalhistas com <em>precisão pericial</em>, em minutos, em todo o Brasil.
            </h1>
            <p className="lead">
              O Agente Perito combina legislação atualizada (CLT, Lei 14.905/2024, ADC 58/STF),
              metodologia PJe-Calc e uma calculadora completa de verbas — para advogados, RH e
              trabalhadores que não podem errar a conta.
            </p>
            <div className="hero-ctas">
              <button className="btn brass" onClick={goStart}>Abrir calculadora</button>
              <button className="btn ghost" onClick={goChat}>Falar com o perito IA</button>
            </div>
            <div className="trustline">
              <div><strong>9</strong>verbas calculadas</div>
              <div><strong>IPCA-E / SELIC</strong>índices atualizados</div>
              <div><strong>27</strong>estados atendidos</div>
            </div>
          </div>
          <div>
            <div className="seal">
              <div className="center">
                <div className="num">101%</div>
                <div className="lbl">Acurácia&nbsp;alvo</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">O que o agente faz</div>
            <h2>Três instrumentos, um único dossiê pericial.</h2>
          </div>
          <div className="ledger">
            <div className="ledger-row">
              <div className="lr-art">Art. 1º</div>
              <div className="lr-title">Calculadora de Verbas</div>
              <div className="lr-desc">
                Horas extras, adicional noturno, DSR sobre HE, insalubridade, periculosidade,
                férias + 1/3, 13º salário, FGTS e multa de 40% — com histórico salvo por caso.
              </div>
            </div>
            <div className="ledger-row">
              <div className="lr-art">Art. 2º</div>
              <div className="lr-title">Base de Conhecimento</div>
              <div className="lr-desc">
                CLT, Código Civil com as alterações da Lei nº 14.905/2024, Lei nº 8.177/91, Súmulas
                e OJs do TST, ADC 58/STF, metodologia PJe-Calc, INSS e IRRF por RRA.
              </div>
            </div>
            <div className="ledger-row">
              <div className="lr-art">Art. 3º</div>
              <div className="lr-title">Consulta com o Perito IA</div>
              <div className="lr-desc">
                Descreva o caso e receba uma análise fundamentada, com histórico de conversas
                salvo na sua conta.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Como funciona</div>
            <h2>Do lançamento ao dossiê, em três passos.</h2>
          </div>
          <div className="steps">
            <div className="step">
              <div className="n">01</div>
              <h4>Crie sua conta</h4>
              <p>Cadastro gratuito com 15 mensagens de IA e 20 cálculos por mês.</p>
            </div>
            <div className="step">
              <div className="n">02</div>
              <h4>Descreva o caso</h4>
              <p>Admissão, demissão, salário-base, jornada e verbas pleiteadas.</p>
            </div>
            <div className="step">
              <div className="n">03</div>
              <h4>Receba o resultado fundamentado</h4>
              <p>Valores, fórmula aplicada e base legal citada — salvos no seu histórico.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="cta-band">
        <div className="wrap">
          <div>
            <h3>Sua perícia trabalhista, padronizada em todo o território nacional.</h3>
            <p>Construído pela Voxta CodeLabs para escritórios, departamentos de RH e profissionais autônomos.</p>
          </div>
          <button className="btn brass" onClick={goStart}>Começar agora</button>
        </div>
      </footer>
    </>
  );
}
