"use client";
import { useMemo } from "react";
import { useData } from "./data";
import { cash, fixedForMonth, monthSummary, outByCategory } from "./domain/engine";
import { addMonths, monthOf, todayISO } from "./domain/dates";

export function useFinance(month?: string) {
  const { company, txs, fixed, ready } = useData();
  return useMemo(() => {
    const today = todayISO();
    const ym = month ?? monthOf(today);
    const paid = new Set(txs.map((t) => t.occurrenceKey).filter(Boolean));
    return {
      ready, company, today, ym,
      cash: cash(company?.initialCents ?? 0, txs, today),
      summary: monthSummary(txs, ym),
      prev: monthSummary(txs, addMonths(ym, -1)),
      byCat: outByCategory(txs, ym),
      history: Array.from({ length: 6 }, (_, i) => { const m = addMonths(ym, i - 5); return { ym: m, ...monthSummary(txs, m) }; }),
      fixedMonth: fixedForMonth(fixed, ym).map((o) => ({ ...o, paid: paid.has(o.key) })),
    };
  }, [company, txs, fixed, ready, month]);
}
