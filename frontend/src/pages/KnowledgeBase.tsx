import { useState, type ReactNode } from "react";

interface Article {
  tag: string;
  title: string;
  body: ReactNode;
}

const ARTICLES: Article[] = [
  {
    tag: "ART. 1º",
    title: "Legislação e Jurisprudência",
    body: (
      <>
        <p><strong>CLT</strong> — fundamento da maioria das verbas trabalhistas.</p>
        <p><strong>Código Civil (Lei nº 10.406/2002)</strong> — arts. 389, 395, 404, 406, 418, 591, 772 e 1.336, sobre atualização monetária e juros.</p>
        <p><strong>Lei nº 14.905/2024</strong> — altera o Código Civil sobre atualização monetária e juros, com impacto direto nos cálculos trabalhistas.</p>
        <p><strong>Lei nº 8.177/91, art. 39, §1º</strong> — juros de mora de 1% ao mês na fase pré-judicial.</p>
        <p><strong>Súmulas e OJs do TST</strong> — interpretação de horas <em>in itinere</em>, divisor de horas extras, entre outras.</p>
        <p><strong>ADC nº 58/STF</strong> — pacifica a correção monetária e juros de mora: IPCA-E na fase pré-judicial e SELIC a partir da citação.</p>
      </>
    ),
  },
  {
    tag: "ART. 2º",
    title: "Índices de Correção Monetária e Juros",
    body: (
      <>
        <p><strong>Fase pré-judicial (até a citação):</strong> correção pelo IPCA-E (IBGE); juros de 1% ao mês, não capitalizados, pro rata die.</p>
        <p><strong>Fase judicial (a partir da citação):</strong> aplica-se exclusivamente a Taxa SELIC, que já engloba correção e juros — sem cumulação com outro índice.</p>
        <p><strong>Art. 406 do Código Civil (nova redação):</strong> taxa legal = SELIC deduzida do IPCA. Se o resultado for negativo, considera-se 0 (zero) no período.</p>
      </>
    ),
  },
  {
    tag: "ART. 3º",
    title: "Verbas Trabalhistas e Fórmulas",
    body: (
      <table className="kbtable">
        <tbody>
          <tr><th>Verba</th><th>Fórmula</th></tr>
          <tr><td>Horas Extras</td><td className="f">(Salário/Divisor) × (1+Adicional) × Qtd. Horas</td></tr>
          <tr><td>Adicional Noturno</td><td className="f">(Salário/Divisor) × 20% × Horas Noturnas</td></tr>
          <tr><td>DSR sobre HE</td><td className="f">(Total HE/Dias Úteis) × Domingos e Feriados</td></tr>
          <tr><td>Insalubridade</td><td className="f">Salário Mínimo × % (10/20/40)</td></tr>
          <tr><td>Periculosidade</td><td className="f">Salário-base × 30%</td></tr>
          <tr><td>Férias + 1/3</td><td className="f">(Base/12 × Meses) × 4/3</td></tr>
          <tr><td>13º Salário</td><td className="f">(Base/12) × Meses Trabalhados</td></tr>
          <tr><td>FGTS</td><td className="f">Base de Cálculo × 8%</td></tr>
          <tr><td>Multa FGTS</td><td className="f">Saldo Total FGTS × 40%</td></tr>
        </tbody>
      </table>
    ),
  },
  {
    tag: "ART. 4º",
    title: "Metodologia PJe-Calc",
    body: (
      <>
        <p>Sistema oficial de cálculo da Justiça do Trabalho. Estrutura de parametrização:</p>
        <p><strong>Parametrização inicial</strong> — dados do processo, partes, admissão/demissão, jornada.</p>
        <p><strong>Histórico salarial</strong> — lançamento mês a mês de salários e remunerações.</p>
        <p><strong>Férias e afastamentos</strong> — registro de períodos que impactam o contrato.</p>
        <p><strong>Verbas</strong> — inserção das verbas deferidas, com base de cálculo e período de apuração.</p>
        <p><strong>INSS</strong> — cálculo por competência, observando teto e alíquotas progressivas.</p>
        <p><strong>IRRF</strong> — regime de Rendimentos Recebidos Acumuladamente (RRA), conforme IN RFB nº 1.500/2014.</p>
      </>
    ),
  },
  {
    tag: "ART. 5º",
    title: "Referências Oficiais",
    body: (
      <p>
        Planalto — Lei nº 14.905/2024 · TRT-2 — Tabelas de Atualização de Débitos Trabalhistas · CSJT —
        PJe-Calc · Receita Federal — IN RFB nº 1.500/2014. Esta base é atualizada continuamente conforme
        novas leis, jurisprudências e metodologias sejam publicadas.
      </p>
    ),
  },
];

export function KnowledgeBase() {
  const [query, setQuery] = useState("");
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const filtered = ARTICLES.map((a, i) => ({ ...a, index: i })).filter((a) => {
    if (!query.trim()) return true;
    const haystack = (a.title + a.tag).toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  return (
    <section style={{ paddingTop: 56 }}>
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">Fundamentação técnica</div>
          <h2>Base de Conhecimento</h2>
          <p>Legislação, índices de correção e metodologia oficial que fundamentam cada cálculo do Agente Perito.</p>
        </div>

        <div className="kb-search">
          <span style={{ paddingLeft: 8, color: "var(--slate-light)" }}>🔍</span>
          <input
            placeholder="Buscar por lei, verba ou termo — ex.: SELIC, insalubridade, PJe-Calc"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="accordion">
          {filtered.map((a) => (
            <div className="acc-item" key={a.index}>
              <div className="acc-head" onClick={() => setOpenIndex(openIndex === a.index ? null : a.index)}>
                <div>
                  <span className="tag">{a.tag}</span>{" "}
                  <h4 style={{ display: "inline" }}>&nbsp;{a.title}</h4>
                </div>
                <span className="acc-plus">{openIndex === a.index ? "×" : "+"}</span>
              </div>
              {openIndex === a.index && <div className="acc-body-inner">{a.body}</div>}
            </div>
          ))}
          {filtered.length === 0 && <div className="empty-state">Nenhum resultado para "{query}".</div>}
        </div>
      </div>
    </section>
  );
}
