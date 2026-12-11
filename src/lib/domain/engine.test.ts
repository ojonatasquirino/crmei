import { describe, expect, it } from "vitest";
import { cash, fixedForMonth, monthSummary, nextDue, occurrences, outByCategory } from "./engine";
import { parseBRL } from "./money";
import type { FixedCost, Transaction } from "./types";

const tx = (p: Partial<Transaction>): Transaction => ({ id: Math.random().toString(), type: "saida", amountCents: 0, description: "x", category: "Outros", date: "2026-12-10", payment: "Pix", ...p });
const fx = (p: Partial<FixedCost>): FixedCost => ({ id: "f", name: "x", amountCents: 1000, frequency: "mensal", day: 10, startDate: "2026-01-01", remind: true, active: true, ...p });

describe("caixa", () => {
  it("parse em centavos", () => { expect(parseBRL("1.234,56")).toBe(123456); expect(parseBRL("x")).toBeNull(); });
  it("soma inicial, entradas e saídas até hoje; ignora futuro e excluído", () => {
    const txs = [tx({ type: "entrada", amountCents: 5000 }), tx({ amountCents: 2000 }), tx({ amountCents: 900, date: "2026-12-20" }), tx({ amountCents: 700, deleted: true })];
    expect(cash(10000, txs, "2026-12-11")).toBe(13000);
  });
  it("resume o mês e agrupa saídas", () => {
    const txs = [tx({ type: "entrada", amountCents: 5000 }), tx({ amountCents: 2000, category: "Mercadoria" }), tx({ amountCents: 500, category: "Custo fixo" }), tx({ amountCents: 300, category: "Mercadoria" })];
    expect(monthSummary(txs, "2026-12")).toMatchObject({ entrou: 5000, saiu: 2800, sobrou: 2200 });
    expect(outByCategory(txs, "2026-12")[0]).toEqual({ category: "Mercadoria", cents: 2300 });
  });
});

describe("contas fixas", () => {
  it("mensal ajusta dia 31 em mês curto", () => {
    expect(occurrences(fx({ day: 31 }), "2027-02-01", "2027-03-31")).toEqual(["2027-02-28", "2027-03-31"]);
  });
  it("semanal cai sempre no mesmo dia da semana", () => {
    expect(occurrences(fx({ frequency: "semanal", weekday: 5 }), "2026-12-01", "2026-12-31")).toEqual(["2026-12-04", "2026-12-11", "2026-12-18", "2026-12-25"]);
  });
  it("anual só no mês escolhido", () => {
    expect(occurrences(fx({ frequency: "anual", day: 15, month: 3 }), "2026-01-01", "2027-12-31")).toEqual(["2026-03-15", "2027-03-15"]);
  });
  it("personalizado a cada 45 dias", () => {
    expect(occurrences(fx({ frequency: "personalizado", every: 45, unit: "dias", startDate: "2026-11-07" }), "2026-12-01", "2027-02-28")).toEqual(["2026-12-22", "2027-02-05"]);
  });
  it("personalizado em meses escolhidos", () => {
    expect(occurrences(fx({ frequency: "personalizado", unit: "meses", day: 10, months: [3, 6, 9, 12] }), "2026-01-01", "2026-12-31")).toEqual(["2026-03-10", "2026-06-10", "2026-09-10", "2026-12-10"]);
  });
  it("personalizado a cada 2 meses sem meses marcados", () => {
    expect(occurrences(fx({ frequency: "personalizado", unit: "meses", every: 2, day: 5, startDate: "2026-01-05" }), "2026-01-01", "2026-06-30")).toEqual(["2026-01-05", "2026-03-05", "2026-05-05"]);
  });
  it("próximo vencimento e total do mês", () => {
    expect(nextDue(fx({ day: 9 }), "2026-12-11")).toBe("2027-01-09");
    expect(fixedForMonth([fx({ frequency: "semanal", weekday: 5 }), fx({ id: "g" })], "2026-12")).toHaveLength(5);
  });
});
