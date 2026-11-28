import { formatarData, formatarHoras, formatarMoeda } from "@shared/ft";
import type { Filtros, GrupoResumo, Resumo, Totais } from "@/lib/tipos";

type Props = {
  resumo: Resumo;
  totais: Totais;
  filtros: Filtros;
  carregando: boolean;
};

export function AbaResumo({ resumo, totais, filtros, carregando }: Props) {
  const periodo =
    filtros.dataInicio || filtros.dataFim
      ? `${filtros.dataInicio ? formatarData(filtros.dataInicio) : "início"} — ${
          filtros.dataFim ? formatarData(filtros.dataFim) : "hoje"
        }`
      : "Todo o período";

  return (
    <div className="space-y-6">
      <div className="ficha overflow-hidden">
        <div className="hachura h-2 w-full" />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Bloco rotulo="Período" valor={periodo} pequeno />
          <Bloco rotulo="Horas somadas" valor={formatarHoras(totais.minutos)} />
          <Bloco rotulo="Valor total" valor={formatarMoeda(totais.valor)} />
          <Bloco
            rotulo="Em aberto"
            valor={formatarMoeda(totais.pendente)}
            alerta
            nota={`${totais.quantidade} lançamento(s)`}
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <TabelaResumo
          titulo="Por colaborador"
          descricao="Quanto cada pessoa tem a receber no período filtrado."
          grupos={resumo.porColaborador}
          carregando={carregando}
          vazio="Nenhum lançamento no período."
        />
        <TabelaResumo
          titulo="Por posto"
          descricao="Custo de cobertura em cada posto de trabalho."
          grupos={resumo.porPosto}
          carregando={carregando}
          vazio="Nenhum posto com lançamentos."
        />
      </div>

      <TabelaResumo
        titulo="Por dia"
        descricao="Movimento diário de FTs e diárias, do mais recente para o mais antigo."
        grupos={resumo.porDia}
        carregando={carregando}
        vazio="Nenhum dia com lançamentos."
        formatarRotulo={formatarData}
      />
    </div>
  );
}

function Bloco({
  rotulo,
  valor,
  nota,
  alerta,
  pequeno,
}: {
  rotulo: string;
  valor: string;
  nota?: string;
  alerta?: boolean;
  pequeno?: boolean;
}) {
  return (
    <div>
      <p className="rotulo">{rotulo}</p>
      <p
        className={
          (pequeno
            ? "mt-1 text-[13.5px] font-semibold "
            : "numero-ponto titulo-industrial mt-1 text-2xl ") +
          (alerta ? "text-[#8A5A00]" : "")
        }
      >
        {valor}
      </p>
      {nota && <p className="mt-0.5 text-[10.5px] text-muted-foreground">{nota}</p>}
    </div>
  );
}

function TabelaResumo({
  titulo,
  descricao,
  grupos,
  vazio,
  carregando,
  formatarRotulo,
}: {
  titulo: string;
  descricao: string;
  grupos: GrupoResumo[];
  vazio: string;
  carregando: boolean;
  formatarRotulo?: (valor: string) => string;
}) {
  const totalValor = grupos.reduce((acc, item) => acc + item.valor, 0);
  const totalMinutos = grupos.reduce((acc, item) => acc + item.minutos, 0);

  return (
    <section className="ficha">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-foreground/15 px-4 py-3">
        <div>
          <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.14em]">
            {titulo}
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">{descricao}</p>
        </div>
        <p className="numero-ponto text-[12px] font-bold">
          {formatarMoeda(totalValor)}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="rotulo px-4 py-2 !text-[10px]">Nome</th>
              <th className="rotulo px-2 py-2 !text-[10px]">Qtd</th>
              <th className="rotulo px-2 py-2 !text-[10px]">Horas</th>
              <th className="rotulo px-2 py-2 text-right !text-[10px]">Total</th>
              <th className="rotulo px-4 py-2 text-right !text-[10px]">Em aberto</th>
            </tr>
          </thead>
          <tbody>
            {grupos.map(grupo => (
              <tr key={grupo.chave} className="border-b border-border/70 hover:bg-muted/30">
                <td className="px-4 py-2">
                  <p className="text-[13px] font-semibold leading-tight">
                    {formatarRotulo ? formatarRotulo(grupo.rotulo) : grupo.rotulo}
                  </p>
                  {grupo.detalhe && (
                    <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
                      {grupo.detalhe}
                    </p>
                  )}
                </td>
                <td className="numero-ponto px-2 py-2 text-[12.5px]">{grupo.quantidade}</td>
                <td className="numero-ponto whitespace-nowrap px-2 py-2 text-[12.5px]">
                  {formatarHoras(grupo.minutos)}
                </td>
                <td className="numero-ponto px-2 py-2 text-right text-[12.5px] font-semibold">
                  {formatarMoeda(grupo.valor)}
                </td>
                <td
                  className={
                    "numero-ponto px-4 py-2 text-right text-[12.5px] font-semibold " +
                    (grupo.pendente > 0 ? "text-[#8A5A00]" : "text-muted-foreground")
                  }
                >
                  {grupo.pendente > 0 ? formatarMoeda(grupo.pendente) : "—"}
                </td>
              </tr>
            ))}
            {grupos.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[12.5px] text-muted-foreground">
                  {carregando ? "Carregando…" : vazio}
                </td>
              </tr>
            )}
          </tbody>
          {grupos.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-foreground/30 bg-muted/30">
                <td className="px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.1em]">
                  Total
                </td>
                <td className="numero-ponto px-2 py-2 text-[12px] font-bold">
                  {grupos.reduce((acc, item) => acc + item.quantidade, 0)}
                </td>
                <td className="numero-ponto px-2 py-2 text-[12px] font-bold">
                  {formatarHoras(totalMinutos)}
                </td>
                <td className="numero-ponto px-2 py-2 text-right text-[12px] font-bold">
                  {formatarMoeda(totalValor)}
                </td>
                <td className="numero-ponto px-4 py-2 text-right text-[12px] font-bold">
                  {formatarMoeda(grupos.reduce((acc, item) => acc + item.pendente, 0))}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
