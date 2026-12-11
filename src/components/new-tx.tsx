"use client";
import { createContext, useContext, useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { Sheet } from "./ui/sheet";
import { Segmented } from "./ui/segmented";
import { Button } from "./ui/button";
import { Field, Input, Select } from "./ui/input";
import { openAttachment, removeTx, saveTx, uploadAttachment, useData } from "@/lib/data";
import { parseBRL } from "@/lib/domain/money";
import { todayISO } from "@/lib/domain/dates";
import { CATEGORIAS, PAGAMENTOS, type Attachment, type Transaction, type TxType } from "@/lib/domain/types";
import { useSession } from "@/lib/firebase/session";
import { cn } from "@/lib/utils";

export type TxDraft = Partial<Transaction> & { type?: TxType };
const Ctx = createContext<(draft?: TxDraft) => void>(() => {});
export const useNewTx = () => useContext(Ctx);

export function NewTxProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<TxDraft | null>(null);
  return (
    <Ctx.Provider value={(d = {}) => setDraft(d)}>
      {children}
      <Sheet open={!!draft} onOpenChange={(o) => !o && setDraft(null)} title={draft?.id ? "Editar lançamento" : "Novo lançamento"}>
        {draft && <TxForm draft={draft} onDone={() => setDraft(null)} />}
      </Sheet>
    </Ctx.Provider>
  );
}

function TxForm({ draft, onDone }: { draft: TxDraft; onDone: () => void }) {
  const { companyId } = useSession();
  const { company } = useData();
  const cats = CATEGORIAS[company?.businessType ?? "produto"];
  const [type, setType] = useState<TxType>(draft.type ?? "saida");
  const [value, setValue] = useState(draft.amountCents ? (draft.amountCents / 100).toFixed(2).replace(".", ",") : "");
  const [description, setDescription] = useState(draft.description ?? "");
  const [category, setCategory] = useState(draft.category ?? cats[draft.type ?? "saida"][0]);
  const [date, setDate] = useState(draft.date ?? todayISO());
  const [payment, setPayment] = useState(draft.payment ?? "Pix");
  const [attachment, setAttachment] = useState<Attachment | null>(draft.attachment ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(f?: File) {
    if (!f) return;
    setUploading(true); setError("");
    try { setAttachment(await uploadAttachment(companyId!, f)); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível anexar."); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const cents = parseBRL(value);
    if (!cents) return setError("Digite o valor, por exemplo 120,00");
    if (!description.trim()) return setError("Escreva uma descrição");
    setSaving(true); setError("");
    try {
      await saveTx(companyId!, { type, amountCents: cents, description, category, date, payment, attachment, occurrenceKey: draft.occurrenceKey ?? null }, draft.id);
      onDone();
    } catch { setError("Não foi possível salvar. Tente de novo."); setSaving(false); }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <Segmented label="Tipo" value={type} onChange={(t) => { setType(t); if (!cats[t].includes(category)) setCategory(cats[t][0]); }}
        options={[{ value: "entrada", label: "Entrada" }, { value: "saida", label: "Saída" }]} className="w-full" />
      <Field label="Valor">
        <div className="flex h-12 items-center gap-1 rounded-md border border-border px-3 shadow-xs focus-within:ring-[3px] focus-within:ring-ring">
          <span className="text-muted">R$</span>
          <input autoFocus inputMode="decimal" placeholder="0,00" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.,]/g, ""))}
            className={cn("w-full bg-transparent text-2xl font-semibold tracking-tight outline-none tabular-nums placeholder:text-border-strong", type === "entrada" ? "text-positive" : "text-negative")} />
        </div>
      </Field>
      <Field label="Descrição"><Input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120} placeholder={type === "entrada" ? "Ex.: Venda de 3 bolos" : "Ex.: Farinha, ovos e açúcar"} /></Field>
      <div>
        <div className="mb-2 text-sm font-medium">{type === "entrada" ? "Tipo de entrada" : "Tipo de gasto"}</div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Categoria">
          {cats[type].map((c) => (
            <button key={c} type="button" role="radio" aria-checked={category === c} onClick={() => setCategory(c)}
              className={cn("h-8 rounded-md border px-3 text-sm cursor-pointer", category === c ? "border-ring bg-accent font-medium" : "border-border hover:bg-surface-2")}>{c}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={type === "entrada" ? "Recebeu por" : "Pagou com"}><Select value={payment} onChange={(e) => setPayment(e.target.value)}>{PAGAMENTOS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
      </div>
      <div>
        <div className="mb-2 text-sm font-medium">Nota fiscal ou comprovante <span className="font-normal text-muted">(opcional)</span></div>
        {attachment ? (
          <div className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
            <span className="grid size-8 place-items-center rounded-md bg-accent text-positive"><FileText className="size-4" /></span>
            <div className="min-w-0 flex-1"><button type="button" onClick={() => openAttachment(companyId!, attachment)} className="block max-w-full truncate text-left text-sm font-medium underline-offset-4 hover:underline cursor-pointer">{attachment.name}</button><div className="text-xs text-muted">{Math.round(attachment.size / 1024)} KB</div></div>
            <button type="button" onClick={() => setAttachment(null)} aria-label="Remover anexo" className="rounded-md p-1.5 text-muted hover:bg-surface-2 cursor-pointer"><X className="size-4" /></button>
          </div>
        ) : (
          <Button type="button" variant="outline" className="w-full border-dashed" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? "Enviando..." : <><Upload />Tirar foto ou escolher arquivo</>}
          </Button>
        )}
        <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      {error && <p role="alert" className="text-sm text-negative">{error}</p>}
      <Button size="lg" disabled={saving || uploading}>{saving ? "Salvando..." : type === "entrada" ? "Salvar entrada" : "Salvar saída"}</Button>
      {draft.id && <Button type="button" variant="ghost" className="text-negative" onClick={async () => { if (window.confirm("Excluir este lançamento? Ele sai do caixa e dos relatórios.")) { await removeTx(companyId!, draft.id!); onDone(); } }}>Excluir lançamento</Button>}
    </form>
  );
}
