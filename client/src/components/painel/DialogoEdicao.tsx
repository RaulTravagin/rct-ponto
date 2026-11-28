import { useEffect, useState } from "react";
import { Calculator, Save } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { botaoPrimario, botaoSecundario, campoBase } from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import {
  calcularMinutos,
  calcularValorTotal,
  centavosParaInput,
  formatarHoras,
  formatarMoeda,
  valorParaCentavos,
} from "@shared/ft";
import type { Colaborador, Lancamento, Posto } from "@/lib/tipos";

type Props = {
  lancamento: Lancamento;
  aberto: boolean;
  onOpenChange: (aberto: boolean) => void;
  postos: Posto[];
  colaboradores: Colaborador[];
};

export function DialogoEdicao({
  lancamento,
  aberto,
  onOpenChange,
  postos,
  colaboradores,
}: Props) {
  const utils = trpc.useUtils();
  const [form, setForm] = useState({
    colaboradorNome: lancamento.colaboradorNome,
    tipo: lancamento.tipo,
    postoId: lancamento.postoId ? String(lancamento.postoId) : "",
    postoNome: lancamento.postoNome,
    data: lancamento.data,
    horaEntrada: lancamento.horaEntrada,
    horaSaida: lancamento.horaSaida,
    intervaloMinutos: lancamento.intervaloMinutos ? String(lancamento.intervaloMinutos) : "",
    valorHora: centavosParaInput(lancamento.valorHoraCentavos),
    valorTotal: centavosParaInput(lancamento.valorTotalCentavos),
    status: lancamento.status,
    observacao: lancamento.observacao ?? "",
  });
  // Se o total gravado difere do cálculo, ele foi definido manualmente: preserva.
  const [totalManual, setTotalManual] = useState(
    lancamento.valorTotalCentavos !==
      calcularValorTotal(lancamento.minutosTrabalhados, lancamento.valorHoraCentavos)
  );
  const [erro, setErro] = useState<string | null>(null);

  const minutos = calcularMinutos(
    form.horaEntrada,
    form.horaSaida,
    Number(form.intervaloMinutos) || 0
  );
  const valorHoraCentavos = valorParaCentavos(form.valorHora);
  const totalCalculado = calcularValorTotal(minutos, valorHoraCentavos);

  useEffect(() => {
    if (totalManual) return;
    setForm(atual => ({ ...atual, valorTotal: centavosParaInput(totalCalculado) }));
  }, [totalCalculado, totalManual]);

  const salvar = trpc.painel.atualizar.useMutation({
    onSuccess: async () => {
      await utils.painel.listar.invalidate();
      toast.success("Lançamento atualizado.");
      onOpenChange(false);
    },
    onError: falha => setErro(falha.message || "Não foi possível salvar."),
  });

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (form.colaboradorNome.trim().length < 2) {
      setErro("Informe o nome do colaborador.");
      return;
    }
    if (!form.postoNome.trim()) {
      setErro("Informe o posto.");
      return;
    }
    if (minutos <= 0) {
      setErro("Verifique os horários: a jornada ficou com zero horas.");
      return;
    }

    salvar.mutate({
      id: lancamento.id,
      colaboradorNome: form.colaboradorNome.trim(),
      tipo: form.tipo,
      postoId: form.postoId ? Number(form.postoId) : null,
      postoNome: form.postoNome.trim(),
      data: form.data,
      horaEntrada: form.horaEntrada,
      horaSaida: form.horaSaida,
      intervaloMinutos: Number(form.intervaloMinutos) || 0,
      valorHoraCentavos,
      // Sem valor manual, o servidor recalcula a partir das horas.
      valorTotalCentavos:
        totalManual && form.valorTotal.trim() ? valorParaCentavos(form.valorTotal) : null,
      status: form.status,
      observacao: form.observacao.trim() || null,
    });
  }

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-none border-2 border-foreground p-0 sm:max-w-2xl">
        <div className="hachura h-2 w-full" />
        <div className="p-6">
          <DialogHeader>
            <span className="rotulo">Lançamento nº {lancamento.id}</span>
            <DialogTitle className="titulo-industrial text-3xl">
              Corrigir ficha
            </DialogTitle>
            <DialogDescription className="text-[13px] text-muted-foreground">
              Ajuste horários, posto e valores. As horas e o total são recalculados
              automaticamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={enviar} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-nome">
                  Colaborador
                </label>
                <input
                  id="ed-nome"
                  className={campoBase}
                  value={form.colaboradorNome}
                  list="ed-colaboradores"
                  onChange={evento =>
                    setForm(atual => ({ ...atual, colaboradorNome: evento.target.value }))
                  }
                />
                <datalist id="ed-colaboradores">
                  {colaboradores.map(item => (
                    <option key={item.id} value={item.nome} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-tipo">
                  Tipo
                </label>
                <select
                  id="ed-tipo"
                  className={campoBase}
                  value={form.tipo}
                  onChange={evento =>
                    setForm(atual => ({
                      ...atual,
                      tipo: evento.target.value as "ft" | "freelancer",
                    }))
                  }
                >
                  <option value="ft">FT (folga trabalhada)</option>
                  <option value="freelancer">Freelancer</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-posto">
                  Posto
                </label>
                <select
                  id="ed-posto"
                  className={campoBase}
                  value={form.postoId || "outro"}
                  onChange={evento => {
                    const valor = evento.target.value;
                    const encontrado = postos.find(item => String(item.id) === valor);
                    setForm(atual =>
                      valor === "outro"
                        ? { ...atual, postoId: "", postoNome: "" }
                        : { ...atual, postoId: valor, postoNome: encontrado?.nome ?? atual.postoNome }
                    );
                  }}
                >
                  {postos.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.nome}
                    </option>
                  ))}
                  <option value="outro">Outro posto (digitar)</option>
                </select>
                {!form.postoId && (
                  <input
                    className={campoBase + " mt-2"}
                    value={form.postoNome}
                    placeholder="Nome do posto"
                    onChange={evento =>
                      setForm(atual => ({ ...atual, postoNome: evento.target.value }))
                    }
                  />
                )}
              </div>
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-data">
                  Data
                </label>
                <input
                  id="ed-data"
                  type="date"
                  className={campoBase}
                  value={form.data}
                  onChange={evento =>
                    setForm(atual => ({ ...atual, data: evento.target.value }))
                  }
                />
                <div className="mt-2">
                  <label className="rotulo mb-1.5 block" htmlFor="ed-intervalo">
                    Intervalo (min)
                  </label>
                  <input
                    id="ed-intervalo"
                    type="number"
                    min={0}
                    max={600}
                    step={5}
                    placeholder="0"
                    className={campoBase}
                    value={form.intervaloMinutos}
                    onChange={evento =>
                      setForm(atual => ({
                        ...atual,
                        intervaloMinutos: evento.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-entrada">
                  Chegada
                </label>
                <input
                  id="ed-entrada"
                  type="time"
                  className={campoBase + " numero-ponto text-lg"}
                  value={form.horaEntrada}
                  onChange={evento =>
                    setForm(atual => ({ ...atual, horaEntrada: evento.target.value }))
                  }
                />
              </div>
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-saida">
                  Saída
                </label>
                <input
                  id="ed-saida"
                  type="time"
                  className={campoBase + " numero-ponto text-lg"}
                  value={form.horaSaida}
                  onChange={evento =>
                    setForm(atual => ({ ...atual, horaSaida: evento.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-valorhora">
                  Valor/hora (R$)
                </label>
                <input
                  id="ed-valorhora"
                  className={campoBase + " numero-ponto"}
                  inputMode="decimal"
                  value={form.valorHora}
                  onChange={evento =>
                    setForm(atual => ({ ...atual, valorHora: evento.target.value }))
                  }
                />
              </div>
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-valortotal">
                  Valor total (R$)
                </label>
                <input
                  id="ed-valortotal"
                  className={campoBase + " numero-ponto font-semibold"}
                  inputMode="decimal"
                  value={form.valorTotal}
                  onChange={evento => {
                    setTotalManual(true);
                    setForm(atual => ({ ...atual, valorTotal: evento.target.value }));
                  }}
                />
              </div>
              <div>
                <label className="rotulo mb-1.5 block" htmlFor="ed-status">
                  Pagamento
                </label>
                <select
                  id="ed-status"
                  className={campoBase}
                  value={form.status}
                  onChange={evento =>
                    setForm(atual => ({
                      ...atual,
                      status: evento.target.value as "pendente" | "pago",
                    }))
                  }
                >
                  <option value="pendente">Pendente</option>
                  <option value="pago">Pago</option>
                </select>
                {lancamento.pagoEm && (
                  <p className="mt-1 text-[10.5px] text-muted-foreground">
                    Pago em{" "}
                    {new Date(lancamento.pagoEm).toLocaleDateString("pt-BR")}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-dashed border-foreground/25 px-4 py-3">
              <div>
                <p className="rotulo">Horas calculadas</p>
                <p className="numero-ponto titulo-industrial text-2xl">
                  {formatarHoras(minutos)}
                </p>
              </div>
              <div className="text-right">
                <p className="rotulo">Total pelo cálculo</p>
                <p className="numero-ponto text-lg font-semibold">
                  {formatarMoeda(totalCalculado)}
                </p>
              </div>
              <button
                type="button"
                className={botaoSecundario}
                onClick={() => {
                  setTotalManual(false);
                  setForm(atual => ({
                    ...atual,
                    valorTotal: centavosParaInput(totalCalculado),
                  }));
                }}
              >
                <Calculator className="h-3.5 w-3.5" /> Recalcular
              </button>
            </div>
            {totalManual && (
              <p className="text-[11.5px] text-muted-foreground">
                Valor total definido manualmente. Use <strong>Recalcular</strong> para
                voltar ao valor das horas × valor/hora.
              </p>
            )}

            <div>
              <label className="rotulo mb-1.5 block" htmlFor="ed-obs">
                Observação
              </label>
              <textarea
                id="ed-obs"
                rows={2}
                className={campoBase + " resize-none"}
                value={form.observacao}
                onChange={evento =>
                  setForm(atual => ({ ...atual, observacao: evento.target.value }))
                }
              />
            </div>

            {erro && (
              <p className="border-2 border-destructive/60 bg-destructive/10 px-3 py-2 text-[13px] font-medium text-destructive">
                {erro}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <button
                type="button"
                className={botaoSecundario}
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </button>
              <button type="submit" disabled={salvar.isPending} className={botaoPrimario}>
                <Save className="h-4 w-4" />
                {salvar.isPending ? "Salvando…" : "Salvar alterações"}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
