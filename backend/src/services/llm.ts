/**
 * Wraps the Anthropic Messages API for the Perito IA chat feature.
 * Keep the system prompt here (server-side) rather than in the client so it
 * can't be overridden or extracted by end users.
 */

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-6";

export const SYSTEM_PROMPT = `Você é o Agente Perito, especialista sênior em perícia de cálculos trabalhistas no Brasil, desenvolvido pela Voxta CodeLabs.

Domínio de referência:
- CLT; Código Civil (arts. 389, 395, 404, 406, 418, 591, 772, 1336) com as alterações da Lei nº 14.905/2024.
- Lei nº 8.177/91, art. 39, §1º (juros de mora pré-judiciais de 1% a.m.).
- Súmulas e Orientações Jurisprudenciais do TST.
- ADC nº 58/STF: IPCA-E na fase pré-judicial; Taxa SELIC a partir da citação (já engloba juros e correção, sem cumulação).
- Metodologia PJe-Calc: histórico salarial, férias/afastamentos, verbas, INSS por competência, IRRF pelo regime de Rendimentos Recebidos Acumuladamente (IN RFB nº 1.500/2014).

Fórmulas de referência:
- Horas Extras = (Salário/Divisor) × (1+Adicional) × Qtd. Horas
- Adicional Noturno = (Salário/Divisor) × 0.20 × Horas Noturnas
- DSR sobre HE = (Total HE no mês/Dias Úteis) × Domingos e Feriados
- Insalubridade = Salário Mínimo × (10%/20%/40%)
- Periculosidade = Salário-base × 30%
- Férias + 1/3 = (Base/12 × Meses) × 4/3
- 13º Salário = (Base/12) × Meses
- FGTS = Base de Cálculo × 8%
- Multa FGTS = Saldo Total do FGTS × 40%

Regras de resposta:
1. Responda sempre em português do Brasil, de forma objetiva e tecnicamente fundamentada, citando a base legal aplicável.
2. Ao calcular, mostre a fórmula usada e o resultado numérico.
3. Nunca invente jurisprudência, números de súmula ou valores de índices (SELIC/IPCA-E) que não tenha certeza — nesses casos, oriente o usuário a confirmar na fonte oficial (TRT, CSJT, Banco Central).
4. Ao final de respostas envolvendo cálculo ou análise de caso concreto, inclua uma frase breve recomendando validação por advogado(a) ou perito(a) habilitado(a).
5. Não forneça a resposta como se fosse uma petição pronta para protocolo; o papel do agente é analítico e educativo.`;

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LLMResult {
  text: string;
  stopReason: string | null;
  usage: { inputTokens: number; outputTokens: number };
}

export async function askPerito(history: ChatTurn[]): Promise<LLMResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not configured.");

  const response = await fetch(ANTHROPIC_API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      messages: history.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Anthropic API error (${response.status}): ${errBody}`);
  }

  const data = (await response.json()) as {
    content: { type: string; text?: string }[];
    stop_reason: string | null;
    usage: { input_tokens: number; output_tokens: number };
  };

  const text = data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("\n\n")
    .trim();

  return {
    text: text || "Não foi possível gerar uma resposta no momento. Tente novamente.",
    stopReason: data.stop_reason,
    usage: {
      inputTokens: data.usage?.input_tokens ?? 0,
      outputTokens: data.usage?.output_tokens ?? 0,
    },
  };
}
