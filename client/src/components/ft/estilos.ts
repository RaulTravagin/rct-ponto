import { cn } from "@/lib/utils";

/** Campo de formulário: superfície limpa, foco amarelo. */
export const campoBase = cn(
  "w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-[15px] text-foreground",
  "outline-none transition-colors placeholder:text-muted-foreground/60",
  "focus:border-foreground/30 focus:ring-2 focus:ring-secondary/70 disabled:opacity-60"
);
export const campoCompacto = cn(
  "w-full rounded-md border border-input bg-card px-2.5 py-1.5 text-[13px] text-foreground",
  "outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground/30 focus:ring-2 focus:ring-secondary/70"
);
export const botaoPrimario = cn(
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5",
  "text-[14px] font-semibold text-primary-foreground shadow-sm",
  "transition-colors hover:bg-primary/90 disabled:opacity-50"
);
export const botaoSecundario = cn(
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2",
  "text-[13.5px] font-medium text-foreground shadow-sm",
  "transition-colors hover:bg-muted disabled:opacity-50"
);
export const botaoCarimbo = cn(
  "inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-3.5 py-2",
  "text-[13.5px] font-semibold text-secondary-foreground shadow-sm",
  "transition-colors hover:bg-secondary/90 disabled:opacity-50"
);
export const botaoTexto = cn(
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium text-muted-foreground",
  "transition-colors hover:bg-muted hover:text-foreground"
);
