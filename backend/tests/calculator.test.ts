import { describe, it, expect } from "vitest";
import {
  horaNormal,
  horasExtras,
  adicionalNoturno,
  dsrSobreHorasExtras,
  adicionalInsalubridade,
  adicionalPericulosidade,
  feriasMaisTerco,
  decimoTerceiro,
  fgtsMensal,
  multaFgts,
} from "../src/services/calculator.js";

describe("horaNormal", () => {
  it("divides salary by the default 220h divisor", () => {
    expect(horaNormal(2200)).toBeCloseTo(10);
  });
  it("accepts a custom divisor", () => {
    expect(horaNormal(1800, 180)).toBeCloseTo(10);
  });
});

describe("horasExtras", () => {
  it("applies the 50% additional correctly", () => {
    // vh = 3000/220 = 13.636..., *1.5 = 20.4545..., *20h = 409.09...
    expect(horasExtras(3000, 20, 0.5, 220)).toBeCloseTo(409.09, 1);
  });
  it("applies the 100% additional for Sundays/holidays", () => {
    expect(horasExtras(2200, 10, 1, 220)).toBeCloseTo(200);
  });
});

describe("adicionalNoturno", () => {
  it("computes 20% of the normal hour times night hours", () => {
    expect(adicionalNoturno(2200, 40, 220)).toBeCloseTo(80);
  });
});

describe("dsrSobreHorasExtras", () => {
  it("distributes overtime pay across Sundays/holidays", () => {
    expect(dsrSobreHorasExtras(500, 25, 5)).toBeCloseTo(100);
  });
  it("throws when dias úteis is zero", () => {
    expect(() => dsrSobreHorasExtras(500, 0, 5)).toThrow();
  });
});

describe("adicionalInsalubridade", () => {
  it("applies 10% for grau mínimo", () => {
    expect(adicionalInsalubridade(1518, 1)).toBeCloseTo(151.8);
  });
  it("applies 40% for grau máximo", () => {
    expect(adicionalInsalubridade(1518, 3)).toBeCloseTo(607.2);
  });
});

describe("adicionalPericulosidade", () => {
  it("is 30% of the base salary", () => {
    expect(adicionalPericulosidade(3000)).toBeCloseTo(900);
  });
});

describe("feriasMaisTerco", () => {
  it("adds the constitutional third to full-year vacation", () => {
    expect(feriasMaisTerco(3000, 12)).toBeCloseTo(4000);
  });
  it("prorates for partial periods", () => {
    expect(feriasMaisTerco(3000, 6)).toBeCloseTo(2000);
  });
});

describe("decimoTerceiro", () => {
  it("computes the full 13th salary for 12 months worked", () => {
    expect(decimoTerceiro(3000, 12)).toBeCloseTo(3000);
  });
  it("prorates for partial years", () => {
    expect(decimoTerceiro(3000, 6)).toBeCloseTo(1500);
  });
});

describe("fgtsMensal", () => {
  it("is 8% of total monthly compensation", () => {
    expect(fgtsMensal(3500)).toBeCloseTo(280);
  });
});

describe("multaFgts", () => {
  it("is 40% of the total FGTS balance", () => {
    expect(multaFgts(15000)).toBeCloseTo(6000);
  });
});
