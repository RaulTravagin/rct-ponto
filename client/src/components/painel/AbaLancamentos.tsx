import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Download,
  FilterX,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { DialogoEdicao } from "@/components/painel/DialogoEdicao";
import {
  botaoCarimbo,
  botaoSecundario,
  campoCompacto,
} from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import { baixarCSV, numeroBR } from "@/lib/csv";
import {
  ROTULOS_TIPO,
  ROTULOS_TIPO_CURTO,
  formatarData,
  formatarHoras,
  formatarMoeda,
} from "@shared/ft";
import { limitesMes, ultimosDias } from "@/lib/tipos";
import type {
  Colaborador,
  Filtros,
  Lancamento,
  Posto,
  Totais,
} from "@/lib/tipos";

type Props = {
  lancamentos: Lancamento[];
  totais: Totais;
  carregando: boolean;
  filtros: Filtros;
  setFiltros: (filtros: Filtros) => void;
  postos: Posto[];
  colaboradores: Colaborador[];
  aoAbrirCadastros: () => void;
};

export function AbaLancamentos({
  lancamentos,
  totais,
  carregando,
  filtros,
  setFiltros,
  postos,
  colaboradores,
  aoAbrirCadastros,
}: Props) {
  const utils = trpc.useUtils();
  const [selecionados, setSelecionados] = useState<number[]>([]);
  const [editando, setEditando] = useState<Lancamento | null>(null);
  const [confirmando, setConfirmando] = useState<number | null>(null);

  const marcar = trpc.painel.marcarPagamento.useMutation({
    onSuccess: async resultado => {
      await utils.painel.listar.invalidate();
      setSelecionados([]);
      toast.success(
        `${resultado.afetados} lançamento(s) atualizado(s).`
      );
    },
    onError: falha => toast.error(falha.message || "Falha ao atualizar."),
  });

  const excluir = trpc.painel.excluir.useMutation({
    onSuccess: async (_resultado, variaveis) => {
      await utils.painel.listar.invalidate();
      setSelecionados(atual => atual.filter(id => id !== variaveis.id));
      setConfirmando(null);
      toast.success("Lançamento excluído.");
    },
    onError: falha => toast.error(falha.message || "Falha ao excluir."),
  });

  // Seleção não pode sobreviver a mudanças de filtro (ids invisíveis no lote).
  useEffect(() => {
    setSelecionados([]);
  }, [
    filtros.dataInicio,
    filtros.dataFim,
    filtros.postoId,
    filtros.colaboradorId,
    filtros.tipo,
    filtros.status,
    filtros.busca,
  ]);

  const idsVisiveis = useMemo(
    () => new Set(lancamentos.map(item => item.id)),
    [lancamentos]
  );
  const selecionadosVisiveis = selecionados.filter(id => idsVisiveis.has(id));

  const todosSelecionados =
    lancamentos.length > 0 && selecionadosVisiveis.length === lancamentos.length;

  const periodoAtivo = useMemo(() => {
    if (!filtros.dataInicio && !filtros.dataFim) return "Todo o período";
    const inicio = filtros.dataInicio ? formatarData(filtros.dataInicio) : "início";
    const fim = filtros.dataFim ? formatarData(filtros.dataFim) : "hoje";
    return `${inicio} — ${fim}`;
  }, [filtros.dataInicio, filtros.dataFim]);

  function alternarTodos() {
    setSelecionados(todosSelecionados ? [] : lancamentos.map(item => item.id));
  }

  function alternar(id: number) {
    setSelecionados(atual =>
      atual.includes(id) ? atual.filter(item => item !== id) : [...atual, id]
    );
  }

  function exportar() {
    if (lancamentos.length === 0) {
      toast.error("Nada para exportar com os filtros atuais.");
      return;
    }
    baixarCSV(
      `lancamentos-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Data",
        "Pessoa",
        "Vínculo",
        "Posto",
        "Chegada",
        "Saída",
        "Intervalo (min)",
        "Horas",
        "Valor/hora (R$)",
        "Valor total (R$)",
        "Status",
        "Pago em",
        "Observação",
      ],
      lancamentos.map(item => [
        formatarData(item.data),
        item.colaboradorNome,
        ROTULOS_TIPO[item.tipo],
        item.postoNome,
        item.horaEntrada,
        item.horaSaida,
        item.intervaloMinutos,
        formatarHoras(item.minutosTrabalhados),
        numeroBR(item.valorHoraCentavos / 100),
        numeroBR(item.valorTotalCentavos / 100),
        item.status === "pago" ? "Pago" : "Pendente",
        item.pagoEm ? new Date(item.pagoEm).toLocaleDateString("pt-BR") : "",
        item.observacao ?? "",
      ])
    );
    toast.success("CSV gerado.");
  }

  const filtroEspecifico =
    Boolean(filtros.postoId) ||
    Boolean(filtros.colaboradorId) ||
    Boolean(filtros.tipo) ||
    Boolean(filtros.status) ||
    Boolean(filtros.busca);

  const temFiltro =
    Boolean(filtros.dataInicio) ||
    Boolean(filtros.dataFim) ||
    Boolean(filtros.postoId) ||
    Boolean(filtros.colaboradorId) ||
    Boolean(filtros.tipo) ||
    Boolean(filtros.status) ||
    Boolean(filtros.busca);

  return (
    <div className="space-y-6">
      <section className="ficha">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <span className="text-[13px] font-semibold text-foreground">Filtros</span>
          <span className="numero-ponto text-[11px] font-semibold text-muted-foreground">
            {periodoAtivo}
          </span>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-inicio">
              De
            </label>
            <input
              id="f-inicio"
              type="date"
              className={campoCompacto}
              value={filtros.dataInicio ?? ""}
              onChange={evento =>
                setFiltros({ ...filtros, dataInicio: evento.target.value || undefined })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-fim">
              Até
            </label>
            <input
              id="f-fim"
              type="date"
              className={campoCompacto}
              value={filtros.dataFim ?? ""}
              onChange={evento =>
                setFiltros({ ...filtros, dataFim: evento.target.value || undefined })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-posto">
              Posto
            </label>
            <select
              id="f-posto"
              className={campoCompacto}
              value={filtros.postoId ?? ""}
              onChange={evento =>
                setFiltros({
                  ...filtros,
                  postoId: evento.target.value ? Number(evento.target.value) : undefined,
                })
              }
            >
              <option value="">Todos</option>
              {postos.map(item => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-colaborador">
              Pessoa
            </label>
            <select
              id="f-colaborador"
              className={campoCompacto}
              value={filtros.colaboradorId ?? ""}
              onChange={evento =>
                setFiltros({
                  ...filtros,
                  colaboradorId: evento.target.value
                    ? Number(evento.target.value)
                    : undefined,
                })
              }
            >
              <option value="">Todos</option>
              {colaboradores.map(item => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-tipo">
              Vínculo
            </label>
            <select
              id="f-tipo"
              className={campoCompacto}
              value={filtros.tipo ?? ""}
              onChange={evento =>
                setFiltros({
                  ...filtros,
                  tipo: (evento.target.value || undefined) as Filtros["tipo"],
                })
              }
            >
              <option value="">Todos</option>
              <option value="ft">Plantão extra</option>
              <option value="freelancer">Prestador de serviço</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-status">
              Pagamento
            </label>
            <select
              id="f-status"
              className={campoCompacto}
              value={filtros.status ?? ""}
              onChange={evento =>
                setFiltros({
                  ...filtros,
                  status: (evento.target.value || undefined) as Filtros["status"],
                })
              }
            >
              <option value="">Todos</option>
              <option value="pendente">Pendente</option>
              <option value="pago">Pago</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[12px] font-medium text-muted-foreground" htmlFor="f-busca">
              Buscar
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                id="f-busca"
                className={campoCompacto + " pl-8"}
                placeholder="Nome da pessoa ou posto"
                value={filtros.busca ?? ""}
                onChange={evento =>
                  setFiltros({ ...filtros, busca: evento.target.value || undefined })
                }
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <span className="rotulo mr-1">Atalhos</span>
          <button
            type="button"
            className={botaoSecundario}
            onClick={() => setFiltros({ ...filtros, ...limitesMes(0) })}
          >
            Este mês
          </button>
          <button
            type="button"
            className={botaoSecundario}
            onClick={() => setFiltros({ ...filtros, ...limitesMes(-1) })}
          >
            Mês passado
          </button>
          <button
            type="button"
            className={botaoSecundario}
            onClick={() => setFiltros({ ...filtros, ...ultimosDias(30) })}
          >
            Últimos 30 dias
          </button>
          <button
            type="button"
            className={botaoSecundario}
            onClick={() =>
              setFiltros({ ...filtros, dataInicio: undefined, dataFim: undefined })
            }
          >
            Todo o período
          </button>
          {temFiltro && (
            <button
              type="button"
              className={botaoSecundario + " ml-auto"}
              onClick={() => setFiltros({})}
            >
              <FilterX className="h-3.5 w-3.5" /> Limpar tudo
            </button>
          )}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CartaoTotal rotulo="Lançamentos" valor={String(totais.quantidade)} nota="no filtro atual" />
        <CartaoTotal rotulo="Horas" valor={formatarHoras(totais.minutos)} nota="somadas" />
        <CartaoTotal
          rotulo="Total"
          valor={formatarMoeda(totais.valor)}
          nota="horas × valor/hora"
          destaque
        />
        <CartaoTotal
          rotulo="Em aberto"
          valor={formatarMoeda(totais.pendente)}
          nota={`${formatarHoras(totais.pendenteMinutos)} a pagar`}
          alerta={totais.pendente > 0}
        />
      </section>

      <section className="ficha">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-semibold text-foreground">
              {carregando ? "Carregando…" : `${lancamentos.length} lançamento(s)`}
            </span>
            {totais.pago > 0 && (
              <span className="selo selo--pago">
                <BadgeCheck className="h-3 w-3" /> {formatarMoeda(totais.pago)} pago
              </span>
            )}
          </div>
          <button type="button" className={botaoSecundario} onClick={exportar}>
            <Download className="h-3.5 w-3.5" /> Exportar CSV
          </button>
        </div>

        {selecionados.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-accent px-4 py-2.5">
            <span className="text-[12.5px] font-semibold text-[#6b4e00]">
              {selecionadosVisiveis.length} selecionado(s)
            </span>
            <div className="ml-auto flex flex-wrap gap-2">
              <button
                type="button"
                className={botaoCarimbo}
                disabled={marcar.isPending}
                onClick={() => marcar.mutate({ ids: selecionadosVisiveis, status: "pago" })}
              >
                <BadgeCheck className="h-3.5 w-3.5" /> Marcar como pago
              </button>
              <button
                type="button"
                className={botaoSecundario}
                disabled={marcar.isPending}
                onClick={() => marcar.mutate({ ids: selecionadosVisiveis, status: "pendente" })}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Voltar a pendente
              </button>
              <button
                type="button"
                className={botaoSecundario}
                onClick={() => setSelecionados([])}
              >
                Limpar seleção
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="w-9 px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label="Selecionar todos"
                    className="h-4 w-4 rounded accent-[#141414]"
                    checked={todosSelecionados}
                    onChange={alternarTodos}
                  />
                </th>
                {["Data", "Pessoa", "Posto", "Jornada", "Horas", "Valor/h", "Total", "Status", ""].map(
                  (titulo, indice) => (
                    <th
                      key={titulo + indice}
                      className={
                        "whitespace-nowrap px-3 py-2.5 text-[11.5px] font-semibold text-muted-foreground " +
                        (indice >= 5 && indice <= 6 ? "text-right" : "")
                      }
                    >
                      {titulo}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {lancamentos.map(item => (
                <tr
                  key={item.id}
                  className={
                    "border-b border-border/70 align-top transition-colors last:border-0 hover:bg-muted/40 " +
                    (selecionados.includes(item.id) ? "bg-accent/60" : "")
                  }
                >
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Selecionar ${item.colaboradorNome}`}
                      className="h-4 w-4 rounded accent-[#141414]"
                      checked={selecionados.includes(item.id)}
                      onChange={() => alternar(item.id)}
                    />
                  </td>
                  <td className="numero-ponto whitespace-nowrap px-3 py-2.5 text-[13px] font-semibold">
                    {formatarData(item.data)}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="text-[13.5px] font-semibold leading-tight">
                      {item.colaboradorNome}
                    </p>
                    <p className="text-[11px] tracking-wide text-muted-foreground">
                      {ROTULOS_TIPO_CURTO[item.tipo]}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 text-[13px]">{item.postoNome}</td>
                  <td className="numero-ponto whitespace-nowrap px-3 py-2.5 text-[13px]">
                    {item.horaEntrada}–{item.horaSaida}
                    {item.intervaloMinutos > 0 && (
                      <span className="block text-[10.5px] text-muted-foreground">
                        -{item.intervaloMinutos}min
                      </span>
                    )}
                  </td>
                  <td className="numero-ponto whitespace-nowrap px-3 py-2.5 text-[13px] font-semibold">
                    {formatarHoras(item.minutosTrabalhados)}
                  </td>
                  <td className="numero-ponto whitespace-nowrap px-3 py-2.5 text-right text-[12.5px] text-muted-foreground">
                    {formatarMoeda(item.valorHoraCentavos)}
                  </td>
                  <td className="numero-ponto whitespace-nowrap px-3 py-2.5 text-right text-[13.5px] font-bold">
                    {formatarMoeda(item.valorTotalCentavos)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={
                        "selo " + (item.status === "pago" ? "selo--pago" : "selo--pendente")
                      }
                    >
                      {item.status === "pago" ? "Pago" : "Pendente"}
                    </span>
                    {item.pagoEm && (
                      <span className="mt-1 block whitespace-nowrap text-[10.5px] text-muted-foreground">
                        {new Date(item.pagoEm).toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {confirmando === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="border border-destructive px-1.5 py-1 text-[10px] font-bold text-destructive"
                          onClick={() => excluir.mutate({ id: item.id })}
                        >
                          Excluir
                        </button>
                        <button
                          type="button"
                          className="px-1 text-[10px] text-muted-foreground"
                          onClick={() => setConfirmando(null)}
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Editar lançamento"
                          className="p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          onClick={() => setEditando(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Excluir lançamento"
                          className="p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => setConfirmando(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {lancamentos.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center">
                    <p className="text-[13px] font-bold text-muted-foreground">
                      {filtroEspecifico ? "Nenhum lançamento com esses filtros" : "Nenhum lançamento no período"}
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-[12.5px] text-muted-foreground">
                      {filtroEspecifico
                        ? "Ajuste o período ou limpe os filtros para ver tudo."
                        : "Cadastre os postos e a equipe, depois envie o link do formulário para a equipe registrar os plantões."}
                    </p>
                    <button
                      type="button"
                      className={botaoSecundario + " mt-4"}
                      onClick={aoAbrirCadastros}
                    >
                      Cadastrar postos e equipe
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
          <p className="text-[11.5px] text-muted-foreground">
            Plantões extras e diárias de prestadores de serviço. Clique em{" "}
            <Pencil className="inline h-3 w-3" /> para corrigir valores.
          </p>
          <p className="numero-ponto text-[12px] font-bold ">
            Total: {formatarMoeda(totais.valor)}
          </p>
        </div>
      </section>

      {editando && (
        <DialogoEdicao
          key={editando.id}
          lancamento={editando}
          aberto={Boolean(editando)}
          onOpenChange={aberto => {
            if (!aberto) setEditando(null);
          }}
          postos={postos}
          colaboradores={colaboradores}
        />
      )}
    </div>
  );
}

function CartaoTotal({
  rotulo,
  valor,
  nota,
  destaque,
  alerta,
}: {
  rotulo: string;
  valor: string;
  nota?: string;
  destaque?: boolean;
  alerta?: boolean;
}) {
  return (
    <div
      className={
        "ficha px-4 py-3.5 " +
        (destaque ? "!bg-primary text-primary-foreground" : "")
      }
    >
      <p className={"text-[12px] font-medium " + (destaque ? "text-primary-foreground/60" : "text-muted-foreground")}>
        {rotulo}
      </p>
      <p
        className={
          "numero-ponto mt-1 text-[22px] font-bold leading-none tracking-tight " +
          (alerta ? "text-[#8A5A00]" : "")
        }
      >
        {valor}
      </p>
      {nota && (
        <p
          className={
            "mt-1 text-[10.5px] tracking-wide " +
            (destaque ? "text-primary-foreground/60" : "text-muted-foreground")
          }
        >
          {nota}
        </p>
      )}
    </div>
  );
}
