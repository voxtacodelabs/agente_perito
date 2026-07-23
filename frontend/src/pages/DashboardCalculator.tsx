import { useEffect, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { trpc, withAutoRefresh } from "../lib/trpc";

const BRL = (v: number) => (isFinite(v) ? v : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type VerbaType =
  | "horas_extras"
  | "adicional_noturno"
  | "dsr_he"
  | "insalubridade"
  | "periculosidade"
  | "ferias_terco"
  | "decimo_terceiro"
  | "fgts"
  | "multa_fgts";

interface TabDef {
  id: VerbaType;
  label: string;
  formula: string;
  legal: string;
  fields: { key: string; label: string; type: "number" | "select"; defaultValue: number; options?: { value: number; label: string }[] }[];
  compute: (v: Record<string, number>) => number;
}

const TABS: TabDef[] = [
  {
    id: "horas_extras",
    label: "Horas Extras",
    formula: "Fórmula: (Salário / Divisor) × (1 + Adicional) × Qtd. Horas",
    legal: "Divisor comum: 220 (44h/sem) ou 180 (36h/sem). Adicional mínimo de 50%; 100% para domingos/feriados.",
    fields: [
      { key: "salarioBase", label: "Salário-base (R$)", type: "number", defaultValue: 3000 },
      { key: "divisor", label: "Divisor da jornada", type: "select", defaultValue: 220, options: [{ value: 220, label: "220 (44h)" }, { value: 200, label: "200 (40h)" }, { value: 180, label: "180 (36h)" }] },
      { key: "adicional", label: "Adicional", type: "select", defaultValue: 0.5, options: [{ value: 0.5, label: "50% — dias úteis" }, { value: 1, label: "100% — domingos/feriados" }] },
      { key: "qtdHoras", label: "Quantidade de horas extras", type: "number", defaultValue: 20 },
    ],
    compute: (v) => (v.salarioBase / v.divisor) * (1 + v.adicional) * v.qtdHoras,
  },
  {
    id: "adicional_noturno",
    label: "Adicional Noturno",
    formula: "Fórmula: (Salário / Divisor) × 20% × Horas Noturnas",
    legal: "Hora noturna reduzida (52min30s). Considera-se noturno o trabalho entre 22h e 5h.",
    fields: [
      { key: "salarioBase", label: "Salário-base (R$)", type: "number", defaultValue: 3000 },
      { key: "divisor", label: "Divisor da jornada", type: "select", defaultValue: 220, options: [{ value: 220, label: "220 (44h)" }, { value: 200, label: "200 (40h)" }, { value: 180, label: "180 (36h)" }] },
      { key: "qtdHorasNoturnas", label: "Horas noturnas no período", type: "number", defaultValue: 40 },
    ],
    compute: (v) => (v.salarioBase / v.divisor) * 0.2 * v.qtdHorasNoturnas,
  },
  {
    id: "dsr_he",
    label: "DSR sobre HE",
    formula: "Fórmula: (Total HE no mês / Dias Úteis) × Domingos e Feriados",
    legal: "Incide sobre horas extras habituais. Sábados podem ser considerados repouso conforme CCT/ACT.",
    fields: [
      { key: "totalHEMes", label: "Total de horas extras no mês (R$)", type: "number", defaultValue: 500 },
      { key: "diasUteis", label: "Dias úteis no mês", type: "number", defaultValue: 25 },
      { key: "domingosFeriados", label: "Domingos e feriados no mês", type: "number", defaultValue: 5 },
    ],
    compute: (v) => (v.totalHEMes / v.diasUteis) * v.domingosFeriados,
  },
  {
    id: "insalubridade",
    label: "Insalubridade",
    formula: "Fórmula: Base de Cálculo × Percentual (10% / 20% / 40%)",
    legal: "Percentual varia conforme grau de exposição. Base é o salário mínimo, salvo previsão diversa.",
    fields: [
      { key: "baseCalculo", label: "Base de cálculo (R$)", type: "number", defaultValue: 1518 },
      { key: "grau", label: "Grau de insalubridade", type: "select", defaultValue: 1, options: [{ value: 1, label: "Mínimo — 10%" }, { value: 2, label: "Médio — 20%" }, { value: 3, label: "Máximo — 40%" }] },
    ],
    compute: (v) => v.baseCalculo * ({ 1: 0.1, 2: 0.2, 3: 0.4 } as Record<number, number>)[v.grau],
  },
  {
    id: "periculosidade",
    label: "Periculosidade",
    formula: "Fórmula: Salário-base × 30%",
    legal: "Não incide sobre gratificações, prêmios ou participações nos lucros.",
    fields: [{ key: "salarioBase", label: "Salário-base (R$)", type: "number", defaultValue: 3000 }],
    compute: (v) => v.salarioBase * 0.3,
  },
  {
    id: "ferias_terco",
    label: "Férias + 1/3",
    formula: "Fórmula: (Base / 12 × Meses) × 4/3",
    legal: "Proporcional: 1/12 por mês (fração ≥ 15 dias conta como mês completo).",
    fields: [
      { key: "baseCalculo", label: "Base de cálculo mensal (R$)", type: "number", defaultValue: 3000 },
      { key: "mesesTrabalhados", label: "Meses trabalhados", type: "number", defaultValue: 12 },
    ],
    compute: (v) => ((v.baseCalculo / 12) * v.mesesTrabalhados) * (4 / 3),
  },
  {
    id: "decimo_terceiro",
    label: "13º Salário",
    formula: "Fórmula: (Base / 12) × Meses Trabalhados",
    legal: "1/12 por mês de serviço, ou fração ≥ 15 dias.",
    fields: [
      { key: "baseCalculo", label: "Base de cálculo mensal (R$)", type: "number", defaultValue: 3000 },
      { key: "mesesTrabalhados", label: "Meses trabalhados no ano", type: "number", defaultValue: 12 },
    ],
    compute: (v) => (v.baseCalculo / 12) * v.mesesTrabalhados,
  },
  {
    id: "fgts",
    label: "FGTS",
    formula: "Fórmula: Remuneração Total × 8%",
    legal: "Incide sobre salário e verbas remuneratórias.",
    fields: [{ key: "remuneracaoTotal", label: "Remuneração total do mês (R$)", type: "number", defaultValue: 3500 }],
    compute: (v) => v.remuneracaoTotal * 0.08,
  },
  {
    id: "multa_fgts",
    label: "Multa FGTS 40%",
    formula: "Fórmula: Saldo Total do FGTS × 40%",
    legal: "Devida em dispensa sem justa causa.",
    fields: [{ key: "saldoTotalFgts", label: "Saldo total do FGTS (R$)", type: "number", defaultValue: 15000 }],
    compute: (v) => v.saldoTotalFgts * 0.4,
  },
];

interface HistoryRow {
  id: number;
  verbaType: VerbaType;
  caseName: string;
  result: string;
  createdAt: string;
}

export function DashboardCalculator() {
  const [activeTab, setActiveTab] = useState<VerbaType>("horas_extras");
  const [values, setValues] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [limitReached, setLimitReached] = useState(false);

  const tab = TABS.find((t) => t.id === activeTab)!;

  useEffect(() => {
    const defaults: Record<string, number> = {};
    tab.fields.forEach((f) => (defaults[f.key] = f.defaultValue));
    setValues(defaults);
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      const rows = await withAutoRefresh(() => trpc.calculator.history.query({ limit: 20 }));
      setHistory(rows as unknown as HistoryRow[]);
    } catch {
      // history is a nice-to-have; ignore failures silently on first load
    }
  }

  const result = tab.compute(values);

  async function handleSave() {
    setSaving(true);
    setLimitReached(false);
    try {
      await withAutoRefresh(() => trpc.calculator.compute.mutate({ verbaType: activeTab, inputs: values }));
      await loadHistory();
    } catch (err) {
      if (err instanceof TRPCClientError && err.data?.code === "TOO_MANY_REQUESTS") {
        setLimitReached(true);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="section-head" style={{ marginBottom: 24 }}>
        <div className="eyebrow">Instrumento pericial</div>
        <h2>Calculadora de Verbas Trabalhistas</h2>
      </div>

      <div className="calc-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`calc-tab ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="calc-panel">
        <div className="calc-form">
          {tab.fields.map((f) => (
            <div className="field" key={f.key}>
              <label>{f.label}</label>
              {f.type === "select" ? (
                <select value={values[f.key] ?? f.defaultValue} onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))}>
                  {f.options!.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  step="0.01"
                  value={values[f.key] ?? f.defaultValue}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))}
                />
              )}
            </div>
          ))}
        </div>
        <div className="calc-result">
          <div className="result-label">Resultado</div>
          <div className="result-big mono">{BRL(result)}</div>
          <div className="formula-box">{tab.formula}</div>
          <div className="legal-note">{tab.legal}</div>
          <button className="btn" style={{ marginTop: 18 }} onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner" /> : "Salvar no histórico"}
          </button>
          {limitReached && (
            <div className="form-error" style={{ marginTop: 14 }}>
              Limite mensal de cálculos do plano Gratuito atingido. Faça upgrade para continuar salvando.
            </div>
          )}
        </div>
      </div>

      <div className="history-list">
        <h4 style={{ fontSize: 16, marginBottom: 10 }}>Histórico recente</h4>
        {history.length === 0 && <p style={{ color: "var(--slate)", fontSize: 13.5 }}>Nenhum cálculo salvo ainda.</p>}
        {history.map((h) => (
          <div className="history-row" key={h.id}>
            <span>{TABS.find((t) => t.id === h.verbaType)?.label ?? h.verbaType}</span>
            <span className="val mono">{BRL(Number(h.result))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
