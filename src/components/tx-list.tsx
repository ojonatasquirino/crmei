"use client";
import { ArrowDown, ArrowUp, Paperclip } from "lucide-react";
import type { Transaction } from "@/lib/domain/types";
import { formatBRL } from "@/lib/domain/money";
import { shortDate } from "@/lib/domain/dates";
import { useNewTx } from "./new-tx";
import { cn } from "@/lib/utils";

export function TxRow({ t, today }: { t: Transaction; today: string }) {
  const open = useNewTx();
  const inn = t.type === "entrada";
  return (
    <button onClick={() => open(t)} className="flex w-full items-center gap-3 border-t border-border py-3 text-left first:border-t-0 hover:bg-surface-2/60 cursor-pointer">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-md", inn ? "bg-accent text-positive" : "bg-warn-bg text-negative")}>{inn ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{t.description}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted">{t.date === today ? "Hoje" : shortDate(t.date)} · {t.category} · {t.payment}{t.attachment && <Paperclip className="size-3" aria-label="Com anexo" />}</span>
      </span>
      <span className={cn("whitespace-nowrap text-sm font-semibold tabular-nums", inn ? "text-positive" : "text-negative")}>{inn ? "+" : "−"} {formatBRL(t.amountCents)}</span>
    </button>
  );
}
