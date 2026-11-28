import {
  boolean,
  date,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Postos de trabalho onde as FTs e diárias acontecem. */
export const postos = mysqlTable("postos", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  endereco: varchar("endereco", { length: 240 }),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Posto = typeof postos.$inferSelect;
export type InsertPosto = typeof postos.$inferInsert;

/** Pessoas que lançam FT: colaboradores fixos e freelancers. */
export const colaboradores = mysqlTable("colaboradores", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  tipo: mysqlEnum("tipo", ["colaborador", "freelancer"]).default("colaborador").notNull(),
  telefone: varchar("telefone", { length: 32 }),
  /** Valor da hora em centavos, para evitar arredondamento em ponto flutuante. */
  valorHoraCentavos: int("valorHoraCentavos").default(0).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Colaborador = typeof colaboradores.$inferSelect;
export type InsertColaborador = typeof colaboradores.$inferInsert;

/** Lançamento de FT (folga trabalhada) ou diária de freelancer. */
export const lancamentos = mysqlTable("lancamentos", {
  id: int("id").autoincrement().primaryKey(),
  colaboradorId: int("colaboradorId"),
  /** Nome no momento do lançamento: preserva o histórico se o cadastro mudar. */
  colaboradorNome: varchar("colaboradorNome", { length: 120 }).notNull(),
  tipo: mysqlEnum("tipo", ["ft", "freelancer"]).notNull(),
  postoId: int("postoId"),
  postoNome: varchar("postoNome", { length: 120 }).notNull(),
  data: date("data", { mode: "string" }).notNull(),
  horaEntrada: varchar("horaEntrada", { length: 5 }).notNull(),
  horaSaida: varchar("horaSaida", { length: 5 }).notNull(),
  intervaloMinutos: int("intervaloMinutos").default(0).notNull(),
  minutosTrabalhados: int("minutosTrabalhados").default(0).notNull(),
  valorHoraCentavos: int("valorHoraCentavos").default(0).notNull(),
  valorTotalCentavos: int("valorTotalCentavos").default(0).notNull(),
  status: mysqlEnum("status", ["pendente", "pago"]).default("pendente").notNull(),
  observacao: text("observacao"),
  pagoEm: timestamp("pagoEm"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Lancamento = typeof lancamentos.$inferSelect;
export type InsertLancamento = typeof lancamentos.$inferInsert;

/** Configurações simples (senha do painel, etc.). */
export const configuracoes = mysqlTable("configuracoes", {
  chave: varchar("chave", { length: 64 }).primaryKey(),
  valor: text("valor").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Configuracao = typeof configuracoes.$inferSelect;
