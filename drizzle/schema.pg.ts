import {
  boolean,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Espelho do schema MySQL para Postgres (usado no deploy do Render).
 * Mantém os mesmos nomes de tabela e coluna para que o código de consulta
 * seja idêntico nos dois bancos.
 */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 16 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const postos = pgTable("postos", {
  id: serial("id").primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  endereco: varchar("endereco", { length: 240 }),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Posto = typeof postos.$inferSelect;
export type InsertPosto = typeof postos.$inferInsert;

export const colaboradores = pgTable("colaboradores", {
  id: serial("id").primaryKey(),
  nome: varchar("nome", { length: 120 }).notNull(),
  tipo: varchar("tipo", { length: 20 })
    .$type<"colaborador" | "freelancer">()
    .default("colaborador")
    .notNull(),
  telefone: varchar("telefone", { length: 32 }),
  valorHoraCentavos: integer("valorHoraCentavos").default(0).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Colaborador = typeof colaboradores.$inferSelect;
export type InsertColaborador = typeof colaboradores.$inferInsert;

export const lancamentos = pgTable("lancamentos", {
  id: serial("id").primaryKey(),
  colaboradorId: integer("colaboradorId"),
  colaboradorNome: varchar("colaboradorNome", { length: 120 }).notNull(),
  tipo: varchar("tipo", { length: 20 }).$type<"ft" | "freelancer">().notNull(),
  postoId: integer("postoId"),
  postoNome: varchar("postoNome", { length: 120 }).notNull(),
  data: date("data", { mode: "string" }).notNull(),
  horaEntrada: varchar("horaEntrada", { length: 5 }).notNull(),
  horaSaida: varchar("horaSaida", { length: 5 }).notNull(),
  intervaloMinutos: integer("intervaloMinutos").default(0).notNull(),
  minutosTrabalhados: integer("minutosTrabalhados").default(0).notNull(),
  valorHoraCentavos: integer("valorHoraCentavos").default(0).notNull(),
  valorTotalCentavos: integer("valorTotalCentavos").default(0).notNull(),
  status: varchar("status", { length: 12 })
    .$type<"pendente" | "pago">()
    .default("pendente")
    .notNull(),
  observacao: text("observacao"),
  pagoEm: timestamp("pagoEm"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type Lancamento = typeof lancamentos.$inferSelect;
export type InsertLancamento = typeof lancamentos.$inferInsert;

export const configuracoes = pgTable("configuracoes", {
  chave: varchar("chave", { length: 64 }).primaryKey(),
  valor: text("valor").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
export type Configuracao = typeof configuracoes.$inferSelect;
