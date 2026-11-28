import { cn } from "@/lib/utils";

/** Campo de formulário: cantos retos, borda grossa, foco em carimbo. */
export const campoBase = cn(
  "w-full rounded-none border-2 border-foreground/20 bg-card px-3 py-2.5 text-[15px] font-medium text-foreground",
  "outline-none transition-colors placeholder:font-normal placeholder:text-muted-foreground/60",
  "focus:border-foreground focus:ring-2 focus:ring-secondary/60 disabled:opacity-60"
);

export const campoCompacto = cn(
  "w-full rounded-none border-2 border-foreground/20 bg-card px-2 py-1.5 text-[13px] font-medium text-foreground",
  "outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-foreground focus:ring-2 focus:ring-secondary/60"
);

export const botaoPrimario = cn(
  "inline-flex items-center justify-center gap-2 rounded-none border-2 border-foreground bg-primary px-5 py-3",
  "font-display text-[13px] font-bold uppercase tracking-[0.14em] text-primary-foreground",
  "transition-transform hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-0 disabled:translate-y-0 disabled:opacity-50"
);

export const botaoSecundario = cn(
  "inline-flex items-center justify-center gap-2 rounded-none border-2 border-foreground/30 bg-card px-3.5 py-2",
  "font-display text-[11px] font-bold uppercase tracking-[0.12em] text-foreground",
  "transition-colors hover:border-foreground hover:bg-muted disabled:opacity-50"
);

export const botaoCarimbo = cn(
  "inline-flex items-center justify-center gap-2 rounded-none border-2 border-foreground bg-secondary px-3.5 py-2",
  "font-display text-[11px] font-bold uppercase tracking-[0.12em] text-secondary-foreground",
  "transition-colors hover:bg-secondary/85 disabled:opacity-50"
);

export const botaoTexto = cn(
  "inline-flex items-center gap-1.5 rounded-none px-2 py-1 text-[12px] font-semibold text-muted-foreground",
  "transition-colors hover:bg-muted hover:text-foreground"
);
