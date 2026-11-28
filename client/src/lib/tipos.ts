export type TipoLancamento = "ft" | "freelancer";
export type StatusLancamento = "pendente" | "pago";

export type Lancamento = {
  id: number;
  colaboradorId: number | null;
  colaboradorNome: string;
  tipo: TipoLancamento;
  postoId: number | null;
  postoNome: string;
  data: string;
  horaEntrada: string;
  horaSaida: string;
  intervaloMinutos: number;
  minutosTrabalhados: number;
  valorHoraCentavos: number;
  valorTotalCentavos: number;
  status: StatusLancamento;
  observacao: string | null;
  pagoEm: Date | string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type Filtros = {
  dataInicio?: string;
  dataFim?: string;
  postoId?: number;
  colaboradorId?: number;
  tipo?: TipoLancamento;
  status?: StatusLancamento;
  busca?: string;
};

export type Totais = {
  quantidade: number;
  minutos: number;
  valor: number;
  pendente: number;
  pago: number;
  pendenteMinutos: number;
  pagoMinutos: number;
};

export type GrupoResumo = {
  chave: string;
  rotulo: string;
  detalhe?: string;
  quantidade: number;
  minutos: number;
  valor: number;
  pendente: number;
  pago: number;
};

export type Resumo = {
  porColaborador: GrupoResumo[];
  porPosto: GrupoResumo[];
  porDia: GrupoResumo[];
};

export type Posto = {
  id: number;
  nome: string;
  endereco: string | null;
  ativo: boolean;
  createdAt: Date | string;
};

export type Colaborador = {
  id: number;
  nome: string;
  tipo: "colaborador" | "freelancer";
  telefone: string | null;
  valorHoraCentavos: number;
  ativo: boolean;
  createdAt: Date | string;
};

/** Primeiro e último dia de um mês, deslocado a partir do mês atual. */
export function limitesMes(deslocamento = 0): { dataInicio: string; dataFim: string } {
  const agora = new Date();
  const inicio = new Date(agora.getFullYear(), agora.getMonth() + deslocamento, 1);
  const fim = new Date(agora.getFullYear(), agora.getMonth() + deslocamento + 1, 0);
  const iso = (data: Date) =>
    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(
      data.getDate()
    ).padStart(2, "0")}`;
  return { dataInicio: iso(inicio), dataFim: iso(fim) };
}

export function ultimosDias(dias: number): { dataInicio: string; dataFim: string } {
  const fim = new Date();
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - (dias - 1));
  const iso = (data: Date) =>
    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(
      data.getDate()
    ).padStart(2, "0")}`;
  return { dataInicio: iso(inicio), dataFim: iso(fim) };
}
