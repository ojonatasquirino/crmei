"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { saveFixed, useData } from "@/lib/data";
import { useSession } from "@/lib/firebase/session";
import { fixedForMonth, frequencyLabel, nextDue, occurrences } from "@/lib/domain/engine";
import { formatBRL, parseBRL } from "@/lib/domain/money";
import { addDays, monthOf, shortDate, todayISO } from "@/lib/domain/dates";
import type { FixedCost, Frequency } from "@/lib/domain/types";
import { Card, CardTitle, Label } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { PageHeader } from "@/components/shell";
import { cn } from "@/lib/utils";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export default function ContasFixas() {
  const { fixed } = useData();
  const today = todayISO();
  const [editing, setEditing] = useState<Partial<FixedCost> | null>(null);
  const month = fixedForMonth(fixed, monthOf(today));
  const next = fixed.filter((f) => f.active).map((f) => ({ f, d: nextDue(f, today) })).filter((x) => x.d).sort((a, b) => a.d!.localeCompare(b.d!))[0];
  const list = [...fixed].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Contas fixas" subtitle="Cadastre uma vez. O CRMEI lembra no vencimento e mostra no painel quanto isso pesa.">
        <Button onClick={() => setEditing({})}><Plus />Nova conta fixa</Button>
      </PageHeader>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card><Label>Custos fixos neste mês</Label><div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{formatBRL(month.reduce((s, o) => s + o.fixed.amountCents, 0))}</div><p className="mt-1 text-xs text-muted">Semanais, mensais e o que vence no mês</p></Card>
        <Card><Label>Contas ativas</Label><div className="mt-1.5 text-2xl font-semibold tracking-tight">{fixed.filter((f) => f.active).length}</div></Card>
        <Card><Label>Próximo vencimento</Label><div className="mt-1.5 truncate text-2xl font-semibold tracking-tight">{next ? `${next.f.name} · ${next.d === today ? "hoje" : next.d === addDays(today, 1) ? "amanhã" : shortDate(next.d!)}` : "Nenhum"}</div></Card>
      </div>
      <Card className="py-2">
        {list.length === 0 && <p className="py-10 text-center text-sm text-muted">Nenhuma conta fixa ainda. Aluguel, DAS, internet e energia são bons começos.</p>}
        {list.map((f) => (
          <button key={f.id} onClick={() => setEditing(f)} className={cn("flex w-full items-center gap-3 border-t border-border py-3 text-left first:border-t-0 cursor-pointer hover:bg-surface-2/60", !f.active && "opacity-60")}>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{f.name}</span><span className="text-xs text-muted">{frequencyLabel(f)}{f.active && nextDue(f, today) ? ` · próximo ${shortDate(nextDue(f, today)!)}` : ""}</span></span>
            <Badge className="hidden capitalize sm:inline-flex">{f.active ? f.frequency : "Pausada"}</Badge>
            <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatBRL(f.amountCents)}</span>
          </button>
        ))}
      </Card>
      <Sheet open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing?.id ? "Editar conta fixa" : "Nova conta fixa"}>
        {editing && <FixedForm initial={editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </>
  );
}

function FixedForm({ initial, onDone }: { initial: Partial<FixedCost>; onDone: () => void }) {
  const { companyId } = useSession();
  const today = todayISO();
  const [name, setName] = useState(initial.name ?? "");
  const [value, setValue] = useState(initial.amountCents ? (initial.amountCents / 100).toFixed(2).replace(".", ",") : "");
  const [frequency, setFrequency] = useState<Frequency>(initial.frequency ?? "mensal");
  const [day, setDay] = useState(String(initial.day ?? 10));
  const [weekday, setWeekday] = useState(initial.weekday ?? 5);
  const [month, setMonth] = useState(initial.month ?? 1);
  const [every, setEvery] = useState(String(initial.every ?? 3));
  const [unit, setUnit] = useState<"dias" | "semanas" | "meses">(initial.unit ?? "meses");
  const [months, setMonths] = useState<number[]>(initial.months ?? []);
  const [startDate, setStartDate] = useState(initial.startDate ?? today);
  const [remind, setRemind] = useState(initial.remind ?? true);
  const [error, setError] = useState("");

  const d = Math.min(31, Math.max(1, Number(day) || 1));
  const draft: Omit<FixedCost, "id"> = {
    name: name.trim(), amountCents: parseBRL(value) ?? 0, frequency, remind, active: initial.active ?? true,
    startDate: frequency === "personalizado" && unit !== "meses" ? startDate : initial.startDate ?? `${monthOf(today)}-01`,
    ...(frequency === "semanal" && { weekday }),
    ...((frequency === "mensal" || frequency === "anual" || (frequency === "personalizado" && unit === "meses")) && { day: d }),
    ...(frequency === "anual" && { month }),
    ...(frequency === "personalizado" && { every: Math.max(1, Number(every) || 1), unit, months: unit === "meses" ? months : [] }),
  };
  const preview = occurrences({ ...draft, id: "p", active: true }, today, addDays(today, 400)).slice(0, 4);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name) return setError("Dê um nome para a conta");
    if (!draft.amountCents) return setError("Digite o valor, por exemplo 99,90");
    try { await saveFixed(companyId!, { ...draft, id: initial.id }); onDone(); } catch { setError("Não foi possível salvar. Tente de novo."); }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Field label="Nome da conta"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Aluguel, DAS, Internet" maxLength={60} autoFocus /></Field>
      <Field label="Valor"><Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0,00" /></Field>
      <div><div className="mb-2 text-sm font-medium">Com que frequência?</div>
        <Segmented label="Frequência" value={frequency} onChange={setFrequency} className="w-full" options={[{ value: "semanal", label: "Semanal" }, { value: "mensal", label: "Mensal" }, { value: "anual", label: "Anual" }, { value: "personalizado", label: "Outra" }]} />
      </div>
      {frequency === "semanal" && <Field label="Dia da semana"><Select value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>{DIAS.map((n, i) => <option key={i} value={i}>{n}</option>)}</Select></Field>}
      {frequency === "mensal" && <Field label="Dia do vencimento"><Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} /></Field>}
      {frequency === "anual" && (
        <div className="grid grid-cols-2 gap-3"><Field label="Dia"><Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
          <Field label="Mês"><Select value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MESES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}</Select></Field></div>
      )}
      {frequency === "personalizado" && (
        <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Repete a cada"><Input type="number" min={1} max={365} value={every} onChange={(e) => setEvery(e.target.value)} /></Field>
            <Field label="Unidade"><Select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}><option value="dias">dias</option><option value="semanas">semanas</option><option value="meses">meses</option></Select></Field>
          </div>
          {unit === "meses" ? (<>
            <Field label="No dia"><Input type="number" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
            <div><div className="mb-2 text-sm font-medium">Ou escolha os meses <span className="font-normal text-muted">(opcional)</span></div>
              <div className="grid grid-cols-6 gap-1.5">{MESES.map((m, i) => { const on = months.includes(i + 1); return (
                <button key={m} type="button" aria-pressed={on} onClick={() => setMonths(on ? months.filter((x) => x !== i + 1) : [...months, i + 1].sort((a, b) => a - b))}
                  className={cn("h-8 rounded-md border text-sm cursor-pointer", on ? "border-ring bg-accent font-medium" : "border-border")}>{m}</button>); })}</div>
            </div>
          </>) : <Field label="A partir de"><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></Field>}
        </div>
      )}
      <p className="text-xs text-muted">Próximos vencimentos: {preview.length ? preview.map((p) => shortDate(p)).join(" · ") : "nenhum no próximo ano"}</p>
      <label className="flex items-center justify-between text-sm">Me lembrar 2 dias antes<input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="size-4 accent-[var(--primary)]" /></label>
      {error && <p role="alert" className="text-sm text-negative">{error}</p>}
      <Button size="lg">Salvar conta fixa</Button>
      {initial.id && <Button type="button" variant="ghost" onClick={async () => { await saveFixed(companyId!, { ...draft, id: initial.id, active: !(initial.active ?? true) }); onDone(); }}>{initial.active === false ? "Retomar conta" : "Pausar conta"}</Button>}
    </form>
  );
}
