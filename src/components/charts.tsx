"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { formatBRL } from "@/lib/domain/money";
import { monthLabel } from "@/lib/domain/dates";

/** Gráfico de barras no padrão shadcn/ui charts: grade tracejada, barras arredondadas, tooltip em cartão. */
export function InOutChart({ data, height = 220 }: { data: { ym: string; entrou: number; saiu: number }[]; height?: number }) {
  return (
    <div role="img" aria-label="Entrou e saiu nos últimos 6 meses" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="ym" tickLine={false} axisLine={false} tickMargin={10} fontSize={12} stroke="var(--muted)" tickFormatter={(v) => monthLabel(v)} />
          <Tooltip cursor={{ fill: "var(--surface-2)", radius: 6 }} content={({ active, payload, label }) => active && payload?.length ? (
            <div className="min-w-36 rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-xl">
              <div className="mb-1.5 font-medium capitalize">{monthLabel(String(label), true)}</div>
              {payload.map((p) => (
                <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5">
                  <i className="size-2.5 rounded-[2px]" style={{ background: p.color }} />
                  <span className="text-muted">{p.dataKey === "entrou" ? "Entrou" : "Saiu"}</span>
                  <span className="ml-auto font-medium tabular-nums">{formatBRL(Number(p.value))}</span>
                </div>
              ))}
            </div>) : null} />
          <Bar dataKey="entrou" fill="var(--lime)" radius={4} />
          <Bar dataKey="saiu" fill="var(--chart-out)" radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
