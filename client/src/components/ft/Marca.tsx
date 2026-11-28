export function Marca({ tamanho = 44 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="1" width="46" height="46" fill="#101010" />
      <rect x="6" y="6" width="36" height="26" fill="#FFFDF7" />
      <text
        x="24"
        y="26"
        textAnchor="middle"
        fontFamily="Archivo Narrow, Archivo, sans-serif"
        fontWeight="700"
        fontSize="14"
        letterSpacing="0.5"
        fill="#101010"
      >
        RCT
      </text>
      <rect x="6" y="34" width="36" height="8" fill="#E8B23A" />
      <rect x="9" y="37" width="6" height="2" fill="#101010" />
      <rect x="18" y="37" width="6" height="2" fill="#101010" />
      <rect x="27" y="37" width="6" height="2" fill="#101010" />
      <rect x="36" y="37" width="3" height="2" fill="#101010" />
    </svg>
  );
}

export function Cabecalho({
  acao,
}: {
  acao?: React.ReactNode;
}) {
  return (
    <header className="border-b-2 border-foreground/85 bg-card/80 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-3 no-underline">
          <Marca tamanho={38} />
          <span className="leading-none">
            <span className="titulo-industrial block text-[17px] tracking-tight text-foreground">
              RCT Ponto
            </span>
            <span className="rotulo block pt-1 text-[10px] tracking-[0.2em]">
              Folgas trabalhadas
            </span>
          </span>
        </a>
        {acao}
      </div>
    </header>
  );
}
