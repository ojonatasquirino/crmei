"use client";
import { Plus, Wrench } from "lucide-react";
import { useData } from "@/lib/data";
import { formatBRL } from "@/lib/domain/money";
import { todayISO } from "@/lib/domain/dates";
import { Card, Label } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell";
import { useNewTx } from "@/components/new-tx";
import { TxRow } from "@/components/tx-list";

export default function Ferramentas() {
  const { txs } = useData();
  const open = useNewTx();
  const today = todayISO();
  const tools = txs.filter((t) => t.type === "saida" && t.category === "Ferramenta").sort((a, b) => b.date.localeCompare(a.date));
  const year = tools.filter((t) => t.date.startsWith(today.slice(0, 4)));
  return (
    <>
      <PageHeader title="Ferramentas e equipamentos" subtitle="O que você comprou para trabalhar, com nota ou comprovante guardado.">
        <Button onClick={() => open({ type: "saida", category: "Ferramenta" })}><Plus />Adicionar ferramenta</Button>
      </PageHeader>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card><Label>Investido em {today.slice(0, 4)}</Label><div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{formatBRL(year.reduce((s, t) => s + t.amountCents, 0))}</div></Card>
        <Card><Label>Itens registrados</Label><div className="mt-1.5 text-2xl font-semibold tracking-tight">{tools.length}</div></Card>
        <Card><Label>Com nota anexada</Label><div className="mt-1.5 text-2xl font-semibold tracking-tight">{tools.filter((t) => t.attachment).length} de {tools.length}</div></Card>
      </div>
      <Card className="py-2">
        {tools.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted"><Wrench className="size-6" />Nenhuma ferramenta registrada. Batedeira, notebook, máquina de cartão: tudo que ajuda você a trabalhar.</div>
        ) : tools.map((t) => <TxRow key={t.id} t={t} today={today} />)}
      </Card>
    </>
  );
}
