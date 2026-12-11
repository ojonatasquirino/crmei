"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useFinance } from "@/lib/use-finance";
import { useData } from "@/lib/data";
import { formatBRL } from "@/lib/domain/money";
import { monthLabel, shortDate } from "@/lib/domain/dates";
import { Card, CardTitle, Label } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InOutChart } from "@/components/charts";
import { PageHeader } from "@/components/shell";
import { useNewTx } from "@/components/new-tx";
import { TxRow } from "@/components/tx-list";

export default function Painel() {
  const f = useFinance();
  const { txs } = useData();
  const open = useNewTx();
  const s = f.summary;
  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 5);
  const maxCat = f.byCat[0]?.cents ?? 1;
  const diff = f.prev.sobrou ? Math.round(((s.sobrou - f.prev.sobrou) / Math.abs(f.prev.sobrou)) * 100) : null;
  const worst = f.history.filter((h) => h.saiu > h.entrou);

  return (
    <>
      <PageHeader title={`${monthLabel(f.ym, true)[0].toUpperCase()}${monthLabel(f.ym, true).slice(1)} de ${f.ym.slice(0, 4)}`} subtitle={f.company?.name}>
        <Button onClick={() => open()}><Plus />Novo lançamento</Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Card className="col-span-2 border-ring ring-[3px] ring-accent lg:col-span-1">
          <Label>Tenho em caixa</Label>
          <div className="mt-1.5 text-[28px] font-semibold tracking-tight tabular-nums">{formatBRL(f.cash)}</div>
          <p className="mt-1 text-xs text-muted">Soma de tudo que entrou e saiu</p>
        </Card>
        <Card><Label>Entrou no mês</Label><div className="mt-1.5 text-xl font-semibold tracking-tight text-positive tabular-nums lg:text-2xl">+ {formatBRL(s.entrou)}</div><p className="mt-1 text-xs text-muted">{s.nIn} {s.nIn === 1 ? "entrada" : "entradas"}</p></Card>
        <Card><Label>Saiu no mês</Label><div className="mt-1.5 text-xl font-semibold tracking-tight text-negative tabular-nums lg:text-2xl">− {formatBRL(s.saiu)}</div><p className="mt-1 text-xs text-muted">{s.nOut} {s.nOut === 1 ? "gasto" : "gastos"}</p></Card>
        <Card className="col-span-2 lg:col-span-1"><Label>Sobrou no mês</Label><div className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums lg:text-2xl">{formatBRL(s.sobrou)}</div><p className="mt-1 text-xs text-muted">Entrou menos saiu</p></Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div><CardTitle>Entrou × Saiu</CardTitle><Label className="mt-0.5">Últimos 6 meses</Label></div>
            <div className="flex gap-3 text-xs text-muted"><span className="flex items-center gap-1.5"><i className="size-2 rounded-[2px] bg-lime" />Entrou</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-[2px] bg-chart-out" />Saiu</span></div>
          </div>
          <div className="mt-4"><InOutChart data={f.history} /></div>
          <div className="mt-3 text-sm font-medium">{diff === null ? "Primeiro mês com movimento registrado" : diff >= 0 ? `Sobrou ${diff}% a mais que no mês passado` : `Sobrou ${Math.abs(diff)}% a menos que no mês passado`}</div>
          <div className="text-sm text-muted">{worst.length ? `Saiu mais do que entrou em ${worst.map((w) => monthLabel(w.ym)).join(", ")}` : "Nenhum mês com saída maior que entrada"}</div>
        </Card>
        <Card>
          <CardTitle>Para onde foi o dinheiro</CardTitle><Label className="mt-0.5">Saídas do mês por tipo</Label>
          {f.byCat.length === 0 && <p className="py-8 text-center text-sm text-muted">Nenhuma saída neste mês.</p>}
          {f.byCat.map((c) => (
            <div key={c.category} className="mt-4">
              <div className="flex justify-between text-sm"><span>{c.category}</span><span className="font-medium tabular-nums">{formatBRL(c.cents)}</span></div>
              <div className="mt-1.5 h-1.5 rounded-full bg-surface-2"><div className="h-1.5 rounded-full bg-chart-out" style={{ width: `${(c.cents / maxCat) * 100}%` }} /></div>
            </div>
          ))}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="pb-2">
          <div className="mb-2 flex items-center justify-between"><CardTitle>Últimos lançamentos</CardTitle><Link href="/lancamentos" className="text-sm underline-offset-4 hover:underline">Ver todos</Link></div>
          {recent.length ? recent.map((t) => <TxRow key={t.id} t={t} today={f.today} />) : <p className="py-8 text-center text-sm text-muted">Nada lançado ainda. <button onClick={() => open()} className="underline cursor-pointer">Fazer o primeiro lançamento</button></p>}
        </Card>
        <Card className="pb-2">
          <div className="mb-2 flex items-center justify-between"><CardTitle>Contas fixas do mês</CardTitle><Link href="/contas-fixas" className="text-sm underline-offset-4 hover:underline">Gerenciar</Link></div>
          {f.fixedMonth.length === 0 && <p className="py-8 text-center text-sm text-muted">Nenhuma conta fixa cadastrada. <Link href="/contas-fixas" className="underline">Cadastrar</Link></p>}
          {f.fixedMonth.slice(0, 6).map((o) => {
            const late = !o.paid && o.date < f.today;
            return (
              <div key={o.key} className="flex items-center gap-3 border-t border-border py-3 first:border-t-0">
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{o.fixed.name}</div><div className="text-xs text-muted">Vence {o.date === f.today ? "hoje" : shortDate(o.date)}</div></div>
                <Badge tone={o.paid ? "ok" : late ? "warn" : "default"}>{o.paid ? "Pago" : late ? "Atrasada" : "A vencer"}</Badge>
                <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatBRL(o.fixed.amountCents)}</span>
                {!o.paid && <Button size="sm" variant="outline" onClick={() => open({ type: "saida", amountCents: o.fixed.amountCents, description: o.fixed.name, category: "Custo fixo", date: o.date < f.today ? f.today : o.date, occurrenceKey: o.key })}>Pagar</Button>}
              </div>
            );
          })}
        </Card>
      </div>
    </>
  );
}
