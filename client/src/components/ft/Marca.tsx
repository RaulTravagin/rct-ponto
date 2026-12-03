export function Marca({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="0" y="0" width="40" height="40" rx="10" fill="#141414" />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fontWeight="800"
        fontSize="12.5"
        letterSpacing="-0.2"
        fill="#F2C230"
      >
        RCT
      </text>
    </svg>
  );
}

export function Cabecalho({ acao }: { acao?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur">
      <div className="container flex h-[60px] items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-2.5 no-underline">
          <Marca tamanho={34} />
          <span className="leading-tight">
            <span className="block text-[15px] font-semibold tracking-tight text-foreground">
              RCT Ponto
            </span>
            <span className="block text-[11px] text-muted-foreground">
              Plantões e serviços
            </span>
          </span>
        </a>
        {acao}
      </div>
    </header>
  );
}
