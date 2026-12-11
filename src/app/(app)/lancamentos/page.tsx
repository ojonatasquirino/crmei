"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Search } from "lucide-react";
import { useData } from "@/lib/data";
import { monthSummary } from "@/lib/domain/engine";
import { formatBRL, formatSigned } from "@/lib/domain/money";
import { addMonths, monthLabel, monthOf, shortDate, todayISO } from "@/lib/domain/dates";
import type { Transaction } from "@/lib/domain/types";
import { Card, Label } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { PageHeader } from "@/components/shell";
import { useNewTx } from "@/components/new-tx";
import { TxRow } from "@/components/tx-list";

function toCSV(rows: Transaction[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return "﻿" + ["data;tipo;descricao;categoria;pagamento;valor;anexo", ...rows.map((t) => [t.date, t.type, esc(t.description), esc(t.category), t.payment, (t.amountCents / 100).toFixed(2).replace(".", ","), t.attachment ? esc(t.attachment.name) : ""].join(";"))].join("\n");
}

export default function Lancamentos() {
  const { txs } = useData();
  const open = useNewTx();
  const today = todayISO();
  const [month, setMonth] = useState(monthOf(today));
  const [filter, setFilter] = useState<"tudo" | "entrada" | "saida">("tudo");
  const [q, setQ] = useState("");
  const rows = txs
    .filter((t) => monthOf(t.date) === month && (filter === "tudo" || t.type === filter))
    .filter((t) => { const s = q.trim().toLowerCase(); return !s || `${t.description} ${t.category} ${t.payment} ${(t.amountCents / 100).toFixed(2).replace(".", ",")}`.toLowerCase().includes(s); })
    .sort((a, b) => b.date.localeCompare(a.date));
  const sum = monthSummary(txs, month);
  const groups = new Map<string, Transaction[]>();
  for (const t of rows) groups.set(t.date, [...(groups.get(t.date) ?? []), t]);

  function exportCSV() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([toCSV(rows)], { type: "text/csv;charset=utf-8" }));
    a.download = `crmei-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <PageHeader title="Lançamentos" subtitle="Tudo que entrou e saiu do caixa">
        <div className="flex gap-2"><Button variant="outline" onClick={exportCSV}><Download />CSV</Button><Button onClick={() => open()}><Plus />Novo lançamento</Button></div>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex h-9 min-w-56 flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 text-muted shadow-xs">
          <Search className="size-4" /><span className="sr-only">Buscar</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por descrição, tipo ou valor" className="flex-1 bg-transparent text-sm text-foreground outline-none" />
        </label>
        <Segmented label="Filtro" value={filter} onChange={setFilter} options={[{ value: "tudo", label: "Tudo" }, { value: "entrada", label: "Entradas" }, { value: "saida", label: "Saídas" }]} />
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setMonth(addMonths(month, -1))} aria-label="Mês anterior"><ChevronLeft /></Button>
          <span className="w-28 text-center text-sm font-medium capitalize">{monthLabel(month, true)} {month.slice(0, 4)}</span>
          <Button variant="ghost" size="icon" onClick={() => setMonth(addMonths(month, 1))} aria-label="Próximo mês"><ChevronRight /></Button>
        </div>
      </div>
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Card className="p-4"><Label>Entrou</Label><div className="mt-1 font-semibold text-positive tabular-nums md:text-lg">{formatBRL(sum.entrou)}</div></Card>
        <Card className="p-4"><Label>Saiu</Label><div className="mt-1 font-semibold text-negative tabular-nums md:text-lg">{formatBRL(sum.saiu)}</div></Card>
        <Card className="p-4"><Label>Sobrou</Label><div className="mt-1 font-semibold tabular-nums md:text-lg">{formatSigned(sum.sobrou)}</div></Card>
      </div>
      <Card className="py-2">
        {rows.length === 0 && <p className="py-10 text-center text-sm text-muted">Nenhum lançamento aqui. <button onClick={() => open()} className="underline cursor-pointer">Lançar agora</button></p>}
        {[...groups].map(([date, items]) => (
          <div key={date}>
            <div className="pb-1 pt-3 text-xs font-medium uppercase tracking-wider text-muted">{date === today ? "Hoje" : shortDate(date)}</div>
            {items.map((t) => <TxRow key={t.id} t={t} today={today} />)}
          </div>
        ))}
      </Card>
      <p className="mt-3 text-xs text-muted">Toque em um lançamento para editar, ver o anexo ou excluir.</p>
    </>
  );
}
