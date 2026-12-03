/**
 * Regras de cálculo e formatação compartilhadas entre servidor e interface.
 * Tudo em minutos e centavos para evitar erro de ponto flutuante.
 */

export const HORARIO_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function horarioValido(valor: string | null | undefined): boolean {
  return typeof valor === "string" && HORARIO_REGEX.test(valor);
}

/** Converte "08:30" em 510 minutos. Retorna null quando inválido. */
export function horarioParaMinutos(horario: string): number | null {
  if (!horarioValido(horario)) return null;
  const [horas, minutos] = horario.split(":");
  return Number(horas) * 60 + Number(minutos);
}

/**
 * Minutos trabalhados entre entrada e saída, já descontando o intervalo.
 * Quando a saída é menor ou igual à entrada, considera virada de meia-noite.
 */
export function calcularMinutos(
  entrada: string,
  saida: string,
  intervaloMinutos = 0
): number {
  const inicio = horarioParaMinutos(entrada);
  const fim = horarioParaMinutos(saida);
  if (inicio === null || fim === null) return 0;
  // Horários iguais não são uma jornada de 24h: é quase sempre erro de digitação.
  if (fim === inicio) return 0;
  const bruto = fim > inicio ? fim - inicio : fim + 24 * 60 - inicio;
  const liquido = bruto - Math.max(0, intervaloMinutos || 0);
  return liquido > 0 ? liquido : 0;
}

/** Valor total em centavos a partir dos minutos e do valor/hora. */
export function calcularValorTotal(
  minutos: number,
  valorHoraCentavos: number
): number {
  if (minutos <= 0 || valorHoraCentavos <= 0) return 0;
  return Math.round((minutos / 60) * valorHoraCentavos);
}

/** Compara nomes ignorando maiúsculas, acentos e espaços nas pontas. */
export function normalizarNome(valor: string | null | undefined): string {
  return (valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function formatarHoras(minutos: number): string {
  const total = Math.max(0, Math.round(minutos));
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return `${horas}h${String(resto).padStart(2, "0")}`;
}

export function horasDecimais(minutos: number): number {
  return Math.round((minutos / 60) * 100) / 100;
}

export function formatarMoeda(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** Aceita "12,50", "12.50", "1.234,56" ou número e devolve centavos. */
export function valorParaCentavos(valor: string | number | null | undefined): number {
  if (valor === null || valor === undefined || valor === "") return 0;
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? Math.round(valor * 100) : 0;
  }
  const limpo = valor.replace(/[^\d,.-]/g, "").trim();
  if (!limpo) return 0;
  let normalizado: string;
  if (limpo.includes(",")) {
    // Padrão brasileiro: ponto é milhar, vírgula é decimal.
    normalizado = limpo.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    // "1.234" é mil duzentos e trinta e quatro, não um vírgula vinte e três.
    normalizado = limpo.replace(/\./g, "");
  } else {
    normalizado = limpo;
  }
  const numero = Number(normalizado);
  return Number.isFinite(numero) ? Math.round(numero * 100) : 0;
}

export function centavosParaInput(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}

/** "2026-11-27" -> "27/11/2026" sem depender de fuso horário. */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.slice(0, 10).split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

export function dataParaInput(data: Date = new Date()): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

/**
 * Nomenclatura de RH usada na interface, no CSV e nos avisos.
 * Evita termos informais ("FT", "freelancer") que possam sugerir vínculo
 * irregular ou fragilizar a empresa em uma fiscalização trabalhista.
 */
export const ROTULOS_TIPO: Record<string, string> = {
  ft: "Plantão extra",
  freelancer: "Prestador de serviço",
};

/** Versão curta, para tabelas e selos. */
export const ROTULOS_TIPO_CURTO: Record<string, string> = {
  ft: "Plantão extra",
  freelancer: "Prestador",
};

/** Como a pessoa aparece no cadastro. */
export const ROTULOS_VINCULO: Record<string, string> = {
  colaborador: "Colaborador",
  freelancer: "Prestador de serviço",
};

export const ROTULOS_STATUS: Record<string, string> = {
  pendente: "Pendente",
  pago: "Pago",
};
