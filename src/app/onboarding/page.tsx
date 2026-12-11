"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { createCompany } from "@/lib/data";
import { useSession } from "@/lib/firebase/session";
import { parseBRL } from "@/lib/domain/money";
import { monthOf, todayISO } from "@/lib/domain/dates";
import type { BusinessType } from "@/lib/domain/types";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const TEMPLATES = [{ name: "DAS do MEI", day: 20 }, { name: "Aluguel", day: 10 }, { name: "Energia", day: 15 }, { name: "Internet", day: 15 }, { name: "Celular", day: 10 }];

export default function Onboarding() {
  const { user, companyId, loading, setCompanyId } = useSession();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [type, setType] = useState<BusinessType>("produto");
  const [cash, setCash] = useState("");
  const [fixed, setFixed] = useState<Record<string, { on: boolean; value: string; day: string }>>(Object.fromEntries(TEMPLATES.map((t) => [t.name, { on: false, value: "", day: String(t.day) }])));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (!loading && !user) router.replace("/login"); if (!loading && companyId) router.replace("/"); }, [loading, user, companyId, router]);

  async function finish() {
    const ini = cash.trim() ? parseBRL(cash) : 0;
    if (ini === null) { setStep(2); return setError("Valor inválido. Use o formato 1.250,00"); }
    const chosen = TEMPLATES.filter((t) => fixed[t.name].on).map((t) => ({ name: t.name, amountCents: parseBRL(fixed[t.name].value) ?? 0, frequency: "mensal" as const, day: Math.min(31, Math.max(1, Number(fixed[t.name].day) || t.day)), startDate: `${monthOf(todayISO())}-01`, remind: true, active: true }));
    if (chosen.some((f) => !f.amountCents)) return setError("Preencha o valor de cada conta marcada");
    setSaving(true); setError("");
    try { const id = await createCompany({ name, businessType: type, initialCents: ini, fixed: chosen }); setCompanyId(id); router.replace("/"); }
    catch { setSaving(false); setError("Não foi possível criar sua conta. Tente de novo."); }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 p-6 pt-10">
      <Logo />
      <div className="flex gap-1.5" aria-label={`Passo ${step} de 3`}>{[1, 2, 3].map((i) => <span key={i} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-primary" : "bg-border")} />)}</div>
      {step === 1 && (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); if (name.trim()) setStep(2); }}>
          <h1 className="text-2xl font-semibold tracking-tight">Vamos conhecer seu negócio</h1>
          <Field label="Nome do negócio"><Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Doces da Carla" maxLength={80} /></Field>
          <div><div className="mb-2 text-sm font-medium">O que você faz?</div><Segmented label="Tipo de negócio" value={type} onChange={setType} className="w-full" options={[{ value: "produto", label: "Vendo produtos" }, { value: "servico", label: "Presto serviços" }]} /></div>
          <Button size="lg" disabled={!name.trim()}>Continuar</Button>
        </form>
      )}
      {step === 2 && (
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); setError(""); setStep(3); }}>
          <div><h1 className="text-2xl font-semibold tracking-tight">Quanto o negócio tem hoje?</h1><p className="mt-1 text-sm text-muted">Some dinheiro, Pix e banco. É o ponto de partida do seu caixa.</p></div>
          <Field label="Caixa hoje"><Input autoFocus inputMode="decimal" placeholder="0,00" value={cash} onChange={(e) => setCash(e.target.value)} /></Field>
          {error && <p role="alert" className="text-sm text-negative">{error}</p>}
          <Button size="lg">Continuar</Button>
        </form>
      )}
      {step === 3 && (
        <div className="flex flex-col gap-3">
          <div><h1 className="text-2xl font-semibold tracking-tight">Quais contas você paga todo mês?</h1><p className="mt-1 text-sm text-muted">Marque e coloque o valor. Depois dá para adicionar semanais, anuais e outras.</p></div>
          {TEMPLATES.map((t) => { const f = fixed[t.name]; return (
            <div key={t.name} className={cn("rounded-lg border p-3", f.on ? "border-ring bg-accent" : "border-border")}>
              <button type="button" onClick={() => setFixed({ ...fixed, [t.name]: { ...f, on: !f.on } })} aria-pressed={f.on} className="flex w-full items-center gap-3 text-left text-sm font-medium cursor-pointer">
                <span className={cn("grid size-4 place-items-center rounded-[4px] border", f.on ? "border-primary bg-primary text-primary-foreground" : "border-border-strong")}>{f.on && <Check className="size-3" />}</span>{t.name}
              </button>
              {f.on && <div className="mt-3 grid grid-cols-[1fr_88px] gap-2">
                <Input inputMode="decimal" placeholder="Valor" aria-label={`Valor de ${t.name}`} value={f.value} onChange={(e) => setFixed({ ...fixed, [t.name]: { ...f, value: e.target.value } })} />
                <Input type="number" min={1} max={31} aria-label="Dia do vencimento" value={f.day} onChange={(e) => setFixed({ ...fixed, [t.name]: { ...f, day: e.target.value } })} />
              </div>}
            </div>); })}
          {error && <p role="alert" className="text-sm text-negative">{error}</p>}
          <Button size="lg" onClick={finish} disabled={saving}>{saving ? "Criando..." : "Ver meu painel"}</Button>
          <button className="text-sm text-muted underline cursor-pointer" onClick={() => setStep(2)}>Voltar</button>
        </div>
      )}
    </div>
  );
}
