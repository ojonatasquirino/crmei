"use client";
import { useState } from "react";
import { updateCompany, useData } from "@/lib/data";
import { useSession } from "@/lib/firebase/session";
import { parseBRL } from "@/lib/domain/money";
import type { BusinessType } from "@/lib/domain/types";
import { Card, CardTitle, Label } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { PageHeader, toggleTheme } from "@/components/shell";

export default function Ajustes() {
  const { company } = useData();
  const { companyId, user } = useSession();
  const cid = companyId!;
  const owner = company?.ownerUid === user?.uid;
  const [type, setType] = useState<BusinessType>(company?.businessType ?? "produto");
  const [msg, setMsg] = useState("");
  const done = (p: Promise<unknown>, ok = "Salvo") => p.then(() => setMsg(ok)).catch(() => setMsg("Não foi possível salvar. Tente de novo."));

  return (
    <>
      <PageHeader title="Ajustes" subtitle="Seu negócio, o caixa inicial e quem usa o app" />
      {msg && <p role="status" className="mb-4 text-sm text-positive">{msg}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle className="mb-4">Negócio</CardTitle>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const ini = parseBRL(String(fd.get("ini") || "0"));
            if (ini === null) return setMsg("Valor do caixa inicial inválido");
            done(updateCompany(cid, { name: String(fd.get("name")).trim(), businessType: type, initialCents: ini })); }}>
            <Field label="Nome do negócio"><Input name="name" defaultValue={company?.name} maxLength={80} disabled={!owner} /></Field>
            <div><div className="mb-2 text-sm font-medium">O que você faz?</div><Segmented label="Tipo de negócio" value={type} onChange={setType} className="w-full" options={[{ value: "produto", label: "Vendo produtos" }, { value: "servico", label: "Presto serviços" }]} /></div>
            <Field label="Caixa inicial (quanto tinha quando começou a usar)"><Input name="ini" inputMode="decimal" defaultValue={((company?.initialCents ?? 0) / 100).toFixed(2).replace(".", ",")} disabled={!owner} /></Field>
            {owner && <Button className="self-start">Salvar</Button>}
          </form>
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Aparência</CardTitle><Label className="mb-4 mt-0.5">Modo claro ou escuro</Label>
            <Button variant="outline" onClick={toggleTheme}>Alternar modo claro/escuro</Button>
          </Card>
          <Card>
            <CardTitle>Quem usa</CardTitle><Label className="mb-3 mt-0.5">Até 2 pessoas por negócio, com acesso total.</Label>
            <p className="text-sm">{company?.members.length} de 2 pessoas</p>
            {company?.inviteEmails?.[0] && <p className="mt-2 text-sm">Convite pendente para <strong>{company.inviteEmails[0]}</strong>. A pessoa entra com esse e-mail e já cai aqui.</p>}
            {owner && (company?.members.length ?? 0) < 2 && (
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
                if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("E-mail inválido"); done(updateCompany(cid, { inviteEmails: [email] }), "Convite criado"); }}>
                <Input name="email" type="email" placeholder="email@da.pessoa" aria-label="E-mail para convidar" />
                <Button>Convidar</Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
