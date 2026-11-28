import * as mysql from "../../drizzle/schema";
import * as postgres from "../../drizzle/schema.pg";

/**
 * O sistema roda em MySQL no ambiente de desenvolvimento (Manus) e em
 * Postgres no deploy do Render. As tabelas têm os mesmos nomes e colunas,
 * então o restante do código não precisa saber qual banco está ativo.
 */
export const usandoPostgres = /^postgres(ql)?:\/\//i.test(
  process.env.DATABASE_URL ?? ""
);

const escolhido: any = usandoPostgres ? postgres : mysql;

export const postos = escolhido.postos;
export const colaboradores = escolhido.colaboradores;
export const lancamentos = escolhido.lancamentos;
export const configuracoes = escolhido.configuracoes;
export const users = escolhido.users;
