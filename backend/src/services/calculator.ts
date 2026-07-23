/**
 * Pure calculation functions for each verba trabalhista.
 * Kept framework-free and side-effect-free so they are trivial to unit test
 * and to reuse from the tRPC router, batch jobs, or a future PDF export.
 */

export function horaNormal(salarioBase: number, divisor = 220): number {
  return salarioBase / divisor;
}

export function horasExtras(
  salarioBase: number,
  qtdHoras: number,
  adicional: 0.5 | 1 = 0.5,
  divisor = 220
): number {
  const vh = horaNormal(salarioBase, divisor);
  return vh * (1 + adicional) * qtdHoras;
}

export function adicionalNoturno(
  salarioBase: number,
  qtdHorasNoturnas: number,
  divisor = 220,
  adicional = 0.2
): number {
  const vh = horaNormal(salarioBase, divisor);
  return vh * adicional * qtdHorasNoturnas;
}

export function dsrSobreHorasExtras(
  totalHEMes: number,
  diasUteis: number,
  domingosFeriados: number
): number {
  if (diasUteis <= 0) throw new Error("diasUteis deve ser maior que zero.");
  return (totalHEMes / diasUteis) * domingosFeriados;
}

export function adicionalInsalubridade(
  baseCalculo: number,
  grau: 1 | 2 | 3
): number {
  const percentuais = { 1: 0.1, 2: 0.2, 3: 0.4 } as const;
  return baseCalculo * percentuais[grau];
}

export function adicionalPericulosidade(salarioBase: number): number {
  return salarioBase * 0.3;
}

export function feriasMaisTerco(baseCalculo: number, mesesTrabalhados = 12): number {
  const valorFerias = (baseCalculo / 12) * mesesTrabalhados;
  return valorFerias * (4 / 3);
}

export function decimoTerceiro(baseCalculo: number, mesesTrabalhados: number): number {
  return (baseCalculo / 12) * mesesTrabalhados;
}

export function fgtsMensal(remuneracaoTotal: number): number {
  return remuneracaoTotal * 0.08;
}

export function multaFgts(saldoTotalFgts: number): number {
  return saldoTotalFgts * 0.4;
}

export const VERBA_CALCULATORS = {
  horas_extras: (i: {
    salarioBase: number;
    qtdHoras: number;
    adicional: 0.5 | 1;
    divisor?: number;
  }) => horasExtras(i.salarioBase, i.qtdHoras, i.adicional, i.divisor),
  adicional_noturno: (i: { salarioBase: number; qtdHorasNoturnas: number; divisor?: number }) =>
    adicionalNoturno(i.salarioBase, i.qtdHorasNoturnas, i.divisor),
  dsr_he: (i: { totalHEMes: number; diasUteis: number; domingosFeriados: number }) =>
    dsrSobreHorasExtras(i.totalHEMes, i.diasUteis, i.domingosFeriados),
  insalubridade: (i: { baseCalculo: number; grau: 1 | 2 | 3 }) =>
    adicionalInsalubridade(i.baseCalculo, i.grau),
  periculosidade: (i: { salarioBase: number }) => adicionalPericulosidade(i.salarioBase),
  ferias_terco: (i: { baseCalculo: number; mesesTrabalhados?: number }) =>
    feriasMaisTerco(i.baseCalculo, i.mesesTrabalhados),
  decimo_terceiro: (i: { baseCalculo: number; mesesTrabalhados: number }) =>
    decimoTerceiro(i.baseCalculo, i.mesesTrabalhados),
  fgts: (i: { remuneracaoTotal: number }) => fgtsMensal(i.remuneracaoTotal),
  multa_fgts: (i: { saldoTotalFgts: number }) => multaFgts(i.saldoTotalFgts),
} as const;

export type VerbaType = keyof typeof VERBA_CALCULATORS;
