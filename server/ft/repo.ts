import { and, desc, eq, gte, ilike, inArray, like, lte, or, sql, type SQL } from "drizzle-orm";
import type { Colaborador, Lancamento, Posto } from "../../drizzle/schema";
import {
  ROTULOS_TIPO_CURTO,
  calcularMinutos,
  calcularValorTotal,
  normalizarNome,
} from "../../shared/ft";
import { getDb } from "../db";
import { colaboradores, lancamentos, postos, usandoPostgres } from "./tabelas";

async function db() {
  const conexao = await getDb();
  if (!conexao) throw new Error("Banco de dados indisponível");
  return conexao;
}

/** Busca textual: no Postgres usa ILIKE para manter a busca insensível a caixa. */
function contem(coluna: any, termo: string): SQL {
  return usandoPostgres ? ilike(coluna, termo) : like(coluna, termo);
}

/**
 * Insere e devolve o registro criado. O Postgres só retorna o id com
 * `returning()`, enquanto o MySQL devolve `insertId` no cabeçalho do resultado.
 */
async function inserirRetornando(tabela: any, valores: Record<string, unknown>): Promise<any> {
  const conexao = await db();
  if (usandoPostgres) {
    const [criado] = await conexao.insert(tabela).values(valores).returning();
    return criado;
  }
  const resultado = await conexao.insert(tabela).values(valores);
  const id = Number(resultado[0].insertId);
  const [criado] = await conexao.select().from(tabela).where(eq(tabela.id, id)).limit(1);
  return criado;
}

export type FiltrosLancamentos = {
  dataInicio?: string;
  dataFim?: string;
  postoId?: number;
  colaboradorId?: number;
  tipo?: "ft" | "freelancer";
  status?: "pendente" | "pago";
  busca?: string;
};

function condicoes(filtros: FiltrosLancamentos): SQL | undefined {
  const lista: SQL[] = [];
  if (filtros.dataInicio) lista.push(gte(lancamentos.data, filtros.dataInicio));
  if (filtros.dataFim) lista.push(lte(lancamentos.data, filtros.dataFim));
  if (filtros.postoId) lista.push(eq(lancamentos.postoId, filtros.postoId));
  if (filtros.colaboradorId) lista.push(eq(lancamentos.colaboradorId, filtros.colaboradorId));
  if (filtros.tipo) lista.push(eq(lancamentos.tipo, filtros.tipo));
  if (filtros.status) lista.push(eq(lancamentos.status, filtros.status));
  if (filtros.busca && filtros.busca.trim()) {
    const termo = `%${filtros.busca.trim()}%`;
    const busca = or(
      contem(lancamentos.colaboradorNome, termo),
      contem(lancamentos.postoNome, termo)
    );
    if (busca) lista.push(busca);
  }
  if (lista.length === 0) return undefined;
  return and(...lista);
}

export async function listarLancamentos(filtros: FiltrosLancamentos = {}): Promise<Lancamento[]> {
  const conexao = await db();
  return conexao
    .select()
    .from(lancamentos)
    .where(condicoes(filtros))
    .orderBy(desc(lancamentos.data), desc(lancamentos.id));
}

export type Totais = {
  quantidade: number;
  minutos: number;
  valor: number;
  pendente: number;
  pago: number;
  pendenteMinutos: number;
  pagoMinutos: number;
};

export function calcularTotais(linhas: Lancamento[]): Totais {
  return linhas.reduce<Totais>(
    (acc, linha) => {
      acc.quantidade += 1;
      acc.minutos += linha.minutosTrabalhados;
      acc.valor += linha.valorTotalCentavos;
      if (linha.status === "pago") {
        acc.pago += linha.valorTotalCentavos;
        acc.pagoMinutos += linha.minutosTrabalhados;
      } else {
        acc.pendente += linha.valorTotalCentavos;
        acc.pendenteMinutos += linha.minutosTrabalhados;
      }
      return acc;
    },
    { quantidade: 0, minutos: 0, valor: 0, pendente: 0, pago: 0, pendenteMinutos: 0, pagoMinutos: 0 }
  );
}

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

function agrupar(
  linhas: Lancamento[],
  chaveDe: (linha: Lancamento) => string,
  rotuloDe: (linha: Lancamento) => string,
  detalheDe?: (linha: Lancamento) => string | undefined
): GrupoResumo[] {
  const mapa = new Map<string, GrupoResumo>();
  for (const linha of linhas) {
    const chave = chaveDe(linha);
    const atual =
      mapa.get(chave) ??
      {
        chave,
        rotulo: rotuloDe(linha),
        detalhe: detalheDe?.(linha),
        quantidade: 0,
        minutos: 0,
        valor: 0,
        pendente: 0,
        pago: 0,
      };
    atual.quantidade += 1;
    atual.minutos += linha.minutosTrabalhados;
    atual.valor += linha.valorTotalCentavos;
    if (linha.status === "pago") atual.pago += linha.valorTotalCentavos;
    else atual.pendente += linha.valorTotalCentavos;
    mapa.set(chave, atual);
  }
  return Array.from(mapa.values()).sort((a, b) => b.valor - a.valor);
}

export function resumir(linhas: Lancamento[]) {
  return {
    porColaborador: agrupar(
      linhas,
      linha => String(linha.colaboradorId ?? `nome:${linha.colaboradorNome.toLowerCase()}`),
      linha => linha.colaboradorNome,
      linha => ROTULOS_TIPO_CURTO[linha.tipo] ?? ""
    ),
    porPosto: agrupar(
      linhas,
      linha => String(linha.postoId ?? `posto:${linha.postoNome.toLowerCase()}`),
      linha => linha.postoNome
    ),
    porDia: agrupar(
      linhas,
      linha => linha.data,
      linha => linha.data
    ).sort((a, b) => (a.chave < b.chave ? 1 : -1)),
  };
}

export type NovoLancamento = {
  colaboradorId?: number | null;
  colaboradorNome: string;
  tipo: "ft" | "freelancer";
  postoId?: number | null;
  postoNome: string;
  data: string;
  horaEntrada: string;
  horaSaida: string;
  intervaloMinutos: number;
  observacao?: string | null;
};

export async function buscarColaboradorPorNome(nome: string): Promise<Colaborador | undefined> {
  const conexao = await db();
  const linhas = await conexao
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.nome, nome))
    .limit(1);
  return linhas[0];
}

export async function criarLancamento(
  entrada: NovoLancamento,
  valorHoraCentavosInformado?: number
): Promise<Lancamento> {
  const conexao = await db();

  let colaborador: Colaborador | undefined;
  if (entrada.colaboradorId) {
    const linhas = await conexao
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, entrada.colaboradorId))
      .limit(1);
    // Só aceita o vínculo se o nome informado corresponder ao cadastro.
    if (linhas[0] && normalizarNome(linhas[0].nome) === normalizarNome(entrada.colaboradorNome)) {
      colaborador = linhas[0];
    }
  }
  if (!colaborador) {
    colaborador = await buscarColaboradorPorNome(entrada.colaboradorNome.trim());
  }

  let posto: Posto | undefined;
  if (entrada.postoId) {
    const linhas = await conexao
      .select()
      .from(postos)
      .where(eq(postos.id, entrada.postoId))
      .limit(1);
    posto = linhas[0];
  }

  const minutos = calcularMinutos(entrada.horaEntrada, entrada.horaSaida, entrada.intervaloMinutos);
  const valorHora = valorHoraCentavosInformado ?? colaborador?.valorHoraCentavos ?? 0;

  const valores = {
    colaboradorId: colaborador?.id ?? null,
    colaboradorNome: colaborador?.nome ?? entrada.colaboradorNome.trim(),
    tipo: entrada.tipo,
    postoId: posto?.id ?? null,
    postoNome: posto?.nome ?? entrada.postoNome.trim(),
    data: entrada.data,
    horaEntrada: entrada.horaEntrada,
    horaSaida: entrada.horaSaida,
    intervaloMinutos: Math.max(0, entrada.intervaloMinutos || 0),
    minutosTrabalhados: minutos,
    valorHoraCentavos: valorHora,
    valorTotalCentavos: calcularValorTotal(minutos, valorHora),
    observacao: entrada.observacao?.trim() || null,
  };

  return inserirRetornando(lancamentos, valores);
}

export type EdicaoLancamento = {
  id: number;
  colaboradorId?: number | null;
  colaboradorNome?: string;
  tipo?: "ft" | "freelancer";
  postoId?: number | null;
  postoNome?: string;
  data?: string;
  horaEntrada?: string;
  horaSaida?: string;
  intervaloMinutos?: number;
  valorHoraCentavos?: number;
  valorTotalCentavos?: number | null;
  status?: "pendente" | "pago";
  observacao?: string | null;
};

export async function atualizarLancamento(edicao: EdicaoLancamento): Promise<Lancamento> {
  const conexao = await db();
  const [atual] = await conexao
    .select()
    .from(lancamentos)
    .where(eq(lancamentos.id, edicao.id))
    .limit(1);
  if (!atual) throw new Error("Lançamento não encontrado");

  const horaEntrada = edicao.horaEntrada ?? atual.horaEntrada;
  const horaSaida = edicao.horaSaida ?? atual.horaSaida;
  const intervalo = edicao.intervaloMinutos ?? atual.intervaloMinutos;
  const minutos = calcularMinutos(horaEntrada, horaSaida, intervalo);
  const valorHora = edicao.valorHoraCentavos ?? atual.valorHoraCentavos;

  const calculado = calcularValorTotal(minutos, valorHora);
  const valorTotal =
    edicao.valorTotalCentavos === undefined || edicao.valorTotalCentavos === null
      ? calculado
      : Math.max(0, edicao.valorTotalCentavos);

  const status = edicao.status ?? atual.status;
  // Nome corrigido: refaz o vínculo pelo cadastro (ou deixa sem vínculo).
  const nomeFinal = (edicao.colaboradorNome ?? atual.colaboradorNome).trim();
  let colaboradorId =
    edicao.colaboradorId === undefined ? atual.colaboradorId : edicao.colaboradorId;
  if (normalizarNome(nomeFinal) !== normalizarNome(atual.colaboradorNome)) {
    const encontrado = await buscarColaboradorPorNome(nomeFinal);
    colaboradorId = encontrado?.id ?? null;
  } else if (!colaboradorId) {
    const encontrado = await buscarColaboradorPorNome(nomeFinal);
    if (encontrado) colaboradorId = encontrado.id;
  }

  const conjunto = {
    colaboradorId,
    colaboradorNome: edicao.colaboradorNome?.trim() || atual.colaboradorNome,
    tipo: edicao.tipo ?? atual.tipo,
    postoId: edicao.postoId === undefined ? atual.postoId : edicao.postoId,
    postoNome: edicao.postoNome?.trim() || atual.postoNome,
    data: edicao.data ?? atual.data,
    horaEntrada,
    horaSaida,
    intervaloMinutos: Math.max(0, intervalo),
    minutosTrabalhados: minutos,
    valorHoraCentavos: valorHora,
    valorTotalCentavos: valorTotal,
    status,
    observacao: edicao.observacao === undefined ? atual.observacao : edicao.observacao?.trim() || null,
    pagoEm: status === "pago" ? atual.pagoEm ?? new Date() : null,
    updatedAt: new Date(),
  };

  await conexao.update(lancamentos).set(conjunto).where(eq(lancamentos.id, edicao.id));
  const [atualizado] = await conexao
    .select()
    .from(lancamentos)
    .where(eq(lancamentos.id, edicao.id))
    .limit(1);
  return atualizado;
}

export async function excluirLancamento(id: number): Promise<void> {
  const conexao = await db();
  await conexao.delete(lancamentos).where(eq(lancamentos.id, id));
}

export async function marcarPagamento(
  ids: number[],
  status: "pendente" | "pago"
): Promise<number> {
  if (ids.length === 0) return 0;
  const conexao = await db();
  const resultado = await conexao
    .update(lancamentos)
    .set({
      status,
      // Mantém a data do primeiro pagamento quando o registro já estava pago.
      pagoEm: status === "pago" ? sql`COALESCE(${lancamentos.pagoEm}, NOW())` : null,
      updatedAt: new Date(),
    })
    .where(inArray(lancamentos.id, ids));
  return Number(resultado?.[0]?.affectedRows ?? resultado?.rowCount ?? ids.length);
}

export async function listarPostos(incluirInativos = false): Promise<Posto[]> {
  const conexao = await db();
  const base = conexao.select().from(postos);
  const linhas = incluirInativos
    ? await base.orderBy(postos.nome)
    : await base.where(eq(postos.ativo, true)).orderBy(postos.nome);
  return linhas;
}

export async function criarPosto(dados: {
  nome: string;
  endereco?: string | null;
  ativo?: boolean;
}): Promise<Posto> {
  return inserirRetornando(postos, {
    nome: dados.nome.trim(),
    endereco: dados.endereco?.trim() || null,
    ativo: dados.ativo ?? true,
  });
}

export async function atualizarPosto(dados: {
  id: number;
  nome?: string;
  endereco?: string | null;
  ativo?: boolean;
}): Promise<Posto> {
  const conexao = await db();
  const conjunto: Record<string, unknown> = {};
  if (dados.nome !== undefined) conjunto.nome = dados.nome.trim();
  if (dados.endereco !== undefined) conjunto.endereco = dados.endereco?.trim() || null;
  if (dados.ativo !== undefined) conjunto.ativo = dados.ativo;
  if (Object.keys(conjunto).length > 0) {
    await conexao.update(postos).set(conjunto).where(eq(postos.id, dados.id));
  }
  const [atualizado] = await conexao.select().from(postos).where(eq(postos.id, dados.id)).limit(1);
  return atualizado;
}

export async function excluirPosto(id: number): Promise<void> {
  const conexao = await db();
  await conexao.delete(postos).where(eq(postos.id, id));
}

export async function listarColaboradores(incluirInativos = false): Promise<Colaborador[]> {
  const conexao = await db();
  const base = conexao.select().from(colaboradores);
  const linhas = incluirInativos
    ? await base.orderBy(colaboradores.nome)
    : await base.where(eq(colaboradores.ativo, true)).orderBy(colaboradores.nome);
  return linhas;
}

export async function criarColaborador(dados: {
  nome: string;
  tipo: "colaborador" | "freelancer";
  telefone?: string | null;
  valorHoraCentavos?: number;
  ativo?: boolean;
}): Promise<Colaborador> {
  return inserirRetornando(colaboradores, {
    nome: dados.nome.trim(),
    tipo: dados.tipo,
    telefone: dados.telefone?.trim() || null,
    valorHoraCentavos: Math.max(0, dados.valorHoraCentavos ?? 0),
    ativo: dados.ativo ?? true,
  });
}

export async function atualizarColaborador(dados: {
  id: number;
  nome?: string;
  tipo?: "colaborador" | "freelancer";
  telefone?: string | null;
  valorHoraCentavos?: number;
  ativo?: boolean;
}): Promise<Colaborador> {
  const conexao = await db();
  const conjunto: Record<string, unknown> = {};
  if (dados.nome !== undefined) conjunto.nome = dados.nome.trim();
  if (dados.tipo !== undefined) conjunto.tipo = dados.tipo;
  if (dados.telefone !== undefined) conjunto.telefone = dados.telefone?.trim() || null;
  if (dados.valorHoraCentavos !== undefined)
    conjunto.valorHoraCentavos = Math.max(0, dados.valorHoraCentavos);
  if (dados.ativo !== undefined) conjunto.ativo = dados.ativo;
  if (Object.keys(conjunto).length > 0) {
    await conexao.update(colaboradores).set(conjunto).where(eq(colaboradores.id, dados.id));
  }
  const [atualizado] = await conexao
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, dados.id))
    .limit(1);
  return atualizado;
}

export async function excluirColaborador(id: number): Promise<void> {
  const conexao = await db();
  await conexao.delete(colaboradores).where(eq(colaboradores.id, id));
}
