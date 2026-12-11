import { cn } from "@/lib/utils";
export const Input = ({ className, ...p }: React.ComponentProps<"input">) => (
  <input className={cn("h-9 w-full rounded-md border border-border bg-transparent px-3 text-sm shadow-xs outline-none placeholder:text-muted focus-visible:border-line focus-visible:ring-[3px] focus-visible:ring-ring", className)} {...p} />
);
export const Field = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <label className={cn("flex flex-col gap-2 text-sm font-medium text-foreground", className)}>{label}{children}</label>
);
export const Select = ({ className, ...p }: React.ComponentProps<"select">) => (
  <select className={cn("h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring", className)} {...p} />
);
