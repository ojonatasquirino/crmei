import type { FixedCost, ISODate, Transaction } from "./types";
import { addDays, daysInMonth, fromISO, monthOf, toISO } from "./dates";

const live = (t: Transaction) => !t.deleted;
const signed = (t: Transaction) => (t.type === "entrada" ? t.amountCents : -t.amountCents);

/** Caixa = valor inicial + tudo que entrou − tudo que saiu até hoje. Nunca armazenado. */
export function cash(initialCents: number, txs: Transaction[], today: ISODate) {
  return txs.filter((t) => live(t) && t.date <= today).reduce((s, t) => s + signed(t), initialCents);
}

export function monthSummary(txs: Transaction[], ym: string) {
  let entrou = 0, saiu = 0, nIn = 0, nOut = 0;
  for (const t of txs) {
    if (!live(t) || monthOf(t.date) !== ym) continue;
    if (t.type === "entrada") { entrou += t.amountCents; nIn++; } else { saiu += t.amountCents; nOut++; }
  }
  return { entrou, saiu, sobrou: entrou - saiu, nIn, nOut };
}

/** Saídas do mês agrupadas por tipo, maior primeiro. */
export function outByCategory(txs: Transaction[], ym: string) {
  const m = new Map<string, number>();
  for (const t of txs) if (live(t) && t.type === "saida" && monthOf(t.date) === ym) m.set(t.category, (m.get(t.category) ?? 0) + t.amountCents);
  return [...m].map(([category, cents]) => ({ category, cents })).sort((a, b) => b.cents - a.cents);
}

/** Datas em que a conta fixa vence entre from e to (inclusive). */
export function occurrences(f: FixedCost, from: ISODate, to: ISODate): ISODate[] {
  if (!f.active) return [];
  const out: ISODate[] = [];
  const start = f.startDate > from ? f.startDate : from;
  const clampDay = (y: number, m: number, d: number) => toISO(new Date(y, m - 1, Math.min(d, daysInMonth(`${y}-${String(m).padStart(2, "0")}`))));
  const s = fromISO(start), e = fromISO(to);
  if (f.frequency === "semanal") {
    for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) if (d.getDay() === (f.weekday ?? 1)) out.push(toISO(d));
  } else if (f.frequency === "mensal" || f.frequency === "anual" || (f.frequency === "personalizado" && f.unit === "meses")) {
    const begin = fromISO(f.startDate);
    for (let y = s.getFullYear(), m = s.getMonth() + 1; y < e.getFullYear() || (y === e.getFullYear() && m <= e.getMonth() + 1); m === 12 ? (y++, (m = 1)) : m++) {
      if (f.frequency === "anual" && m !== (f.month ?? 1)) continue;
      if (f.frequency === "personalizado") {
        if (f.months?.length) { if (!f.months.includes(m)) continue; }
        else { const diff = (y - begin.getFullYear()) * 12 + (m - 1 - begin.getMonth()); if (diff < 0 || diff % Math.max(1, f.every ?? 1)) continue; }
      }
      const d = clampDay(y, m, f.day ?? 1);
      if (d >= start && d <= to) out.push(d);
    }
  } else {
    const step = Math.max(1, f.every ?? 1) * (f.unit === "semanas" ? 7 : 1);
    for (let d = f.startDate; d <= to; d = addDays(d, step)) if (d >= start) out.push(d);
  }
  return out;
}

/** Próxima data de vencimento a partir de hoje (busca até 2 anos). */
export const nextDue = (f: FixedCost, today: ISODate) => occurrences(f, today, addDays(today, 730))[0] ?? null;

/** Custo das contas fixas que vencem no mês. */
export function fixedForMonth(fixed: FixedCost[], ym: string) {
  const from = `${ym}-01`, to = `${ym}-${String(daysInMonth(ym)).padStart(2, "0")}`;
  return fixed.flatMap((f) => occurrences(f, from, to).map((date) => ({ fixed: f, date, key: `${f.id}:${date}` }))).sort((a, b) => a.date.localeCompare(b.date));
}

export function frequencyLabel(f: FixedCost) {
  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  if (f.frequency === "semanal") return `Toda ${DIAS[f.weekday ?? 1]}`.replace("Toda domingo", "Todo domingo").replace("Toda sábado", "Todo sábado");
  if (f.frequency === "mensal") return `Todo dia ${f.day}`;
  if (f.frequency === "anual") return `Todo ${f.day} de ${MESES[(f.month ?? 1) - 1]}`;
  if (f.unit === "meses" && f.months?.length) return `Dia ${f.day} em ${f.months.map((m) => MESES[m - 1].slice(0, 3)).join(", ")}`;
  return `A cada ${f.every} ${f.unit === "dias" ? (f.every === 1 ? "dia" : "dias") : f.unit === "semanas" ? (f.every === 1 ? "semana" : "semanas") : f.every === 1 ? "mês" : "meses"}`;
}
