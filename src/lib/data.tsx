"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { z } from "zod";
import { auth, db } from "./firebase/client";
import type { Attachment, BusinessType, FixedCost, Transaction } from "./domain/types";

export interface Company { id: string; name: string; ownerUid: string; members: string[]; inviteEmails: string[]; businessType?: BusinessType; initialCents?: number }
interface Data { company: Company | null; txs: Transaction[]; fixed: FixedCost[]; ready: boolean }
const Ctx = createContext<Data>({ company: null, txs: [], fixed: [], ready: false });

export function CompanyDataProvider({ companyId, children }: { companyId: string; children: React.ReactNode }) {
  const [d, setD] = useState<Data>({ company: null, txs: [], fixed: [], ready: false });
  useEffect(() => {
    const base = doc(db, "companies", companyId);
    const got = new Set<string>();
    const mark = (k: string, patch: Partial<Data>) => { got.add(k); setD((s) => ({ ...s, ...patch, ready: got.size === 3 })); };
    const u = [
      onSnapshot(base, (s) => mark("c", { company: { id: s.id, ...(s.data() as Omit<Company, "id">) } })),
      onSnapshot(collection(base, "transactions"), (s) => mark("t", { txs: s.docs.map((x) => ({ id: x.id, ...x.data() }) as Transaction & { status?: string }).filter((t) => !t.deleted && (t.type === "entrada" || t.type === "saida") && (t.status ?? "realizado") === "realizado").map((t) => ({ ...t, payment: t.payment ?? "Pix" })) })),
      onSnapshot(collection(base, FIXED), (s) => mark("f", { fixed: s.docs.map((x) => fromStored(x.id, x.data())).filter((f) => f.amountCents > 0) })),
    ];
    return () => u.forEach((f) => f());
  }, [companyId]);
  return <Ctx.Provider value={d}>{children}</Ctx.Provider>;
}
export const useData = () => useContext(Ctx);

const uid = () => auth.currentUser!.uid;
/** Contas fixas vivem na coleção "recurrences" (compatível com as regras e os dados da versão anterior). */
const FIXED = "recurrences";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fromStored(id: string, d: any): FixedCost {
  if (d.frequency) return { id, ...d } as FixedCost;
  // formato antigo: fixa mensal
  return { id, name: d.description ?? "Conta", amountCents: d.amountCents ?? 0, frequency: "mensal", day: d.dayOfMonth ?? 1, startDate: `${d.startMonth ?? "2026-01"}-01`, remind: true, active: d.active ?? true };
}
const col = (cid: string, name: string) => collection(db, "companies", cid, name);

export const TxInput = z.object({
  type: z.enum(["entrada", "saida"]),
  amountCents: z.number().int().positive("Digite um valor"),
  description: z.string().trim().min(1, "Escreva uma descrição").max(120),
  category: z.string().min(1).max(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  payment: z.string().max(30),
  attachment: z.object({ id: z.string(), name: z.string(), type: z.string(), size: z.number() }).nullable().optional(),
  occurrenceKey: z.string().nullable().optional(),
});
export type TxInput = z.infer<typeof TxInput>;

export async function saveTx(cid: string, input: TxInput, id?: string) {
  const v = TxInput.parse(input);
  const data = { ...v, attachment: v.attachment ?? null, occurrenceKey: v.occurrenceKey ?? null, status: "realizado", paidCents: v.amountCents, paidAt: v.date, deleted: false, updatedBy: uid(), updatedAt: serverTimestamp() };
  if (id) return setDoc(doc(db, "companies", cid, "transactions", id), data, { merge: true });
  return addDoc(col(cid, "transactions"), { ...data, createdBy: uid(), createdAt: serverTimestamp() });
}
export const removeTx = (cid: string, id: string) => updateDoc(doc(db, "companies", cid, "transactions", id), { deleted: true, updatedBy: uid(), updatedAt: serverTimestamp() });

export async function saveFixed(cid: string, f: Omit<FixedCost, "id"> & { id?: string }) {
  const { id, ...rest } = f;
  const clean = { ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)), type: "saida", dayOfMonth: rest.day ?? 1, description: rest.name, category: "Custo fixo" };
  if (id) return setDoc(doc(db, "companies", cid, FIXED, id), clean);
  return addDoc(col(cid, FIXED), clean);
}
export const updateCompany = (cid: string, patch: Partial<Omit<Company, "id" | "ownerUid">>) => updateDoc(doc(db, "companies", cid), patch);

/* ---------- Anexos: guardados no próprio Firestore (até ~600 KB), sem precisar de plano pago ---------- */
const MAX = 600 * 1024;
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b); });
async function compressImage(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  let scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  let last: Blob = file;
  for (let round = 0; round < 4; round++, scale *= 0.7) {
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.8, 0.65, 0.5]) {
      last = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/jpeg", q));
      if (last.size <= MAX) return last;
    }
  }
  return last;
}
export async function uploadAttachment(cid: string, file: File): Promise<Attachment> {
  let blob: Blob = file;
  if (file.type.startsWith("image/")) blob = await compressImage(file);
  else if (file.type !== "application/pdf") throw new Error("Envie uma foto ou um PDF.");
  if (blob.size > MAX) throw new Error("Arquivo grande demais. PDFs até 600 KB; fotos são reduzidas automaticamente.");
  const ref = await addDoc(col(cid, "attachments"), { name: file.name, type: blob.type, size: blob.size, dataUrl: await toDataUrl(blob), createdBy: uid(), createdAt: serverTimestamp() })
    .catch((e) => { throw new Error(String(e?.code).includes("permission") ? "Anexos ainda não estão liberados no servidor. Salve sem anexo por enquanto." : "Não foi possível anexar. Tente de novo."); });
  return { id: ref.id, name: file.name, type: blob.type, size: blob.size };
}
export async function openAttachment(cid: string, a: Attachment) {
  const s = await getDoc(doc(db, "companies", cid, "attachments", a.id));
  const url = s.data()?.dataUrl as string | undefined;
  if (!url) return;
  const blob = await (await fetch(url)).blob();
  window.open(URL.createObjectURL(blob), "_blank");
}

/** Onboarding: empresa e contas fixas numa escrita só. */
export async function createCompany(input: { name: string; businessType: BusinessType; initialCents: number; fixed: Omit<FixedCost, "id">[] }) {
  const me = uid();
  const batch = writeBatch(db);
  const cref = doc(collection(db, "companies"));
  batch.set(cref, { name: input.name.trim(), businessType: input.businessType, initialCents: input.initialCents, ownerUid: me, members: [me], inviteEmails: [], marginCents: 0, createdAt: serverTimestamp() });
  for (const f of input.fixed) batch.set(doc(collection(cref, FIXED)), { ...f, type: "saida", dayOfMonth: f.day ?? 1, description: f.name, category: "Custo fixo" });
  batch.set(doc(db, "users", me), { companyId: cref.id }, { merge: true });
  await batch.commit();
  return cref.id;
}
