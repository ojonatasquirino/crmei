import { cn } from "@/lib/utils";
const tones = { default: "border border-border text-foreground", ok: "border border-ring bg-accent text-positive", warn: "border border-warn-border bg-warn-bg text-warn-fg" };
export const Badge = ({ tone = "default", className, ...p }: React.ComponentProps<"span"> & { tone?: keyof typeof tones }) => (
  <span className={cn("inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium", tones[tone], className)} {...p} />
);
