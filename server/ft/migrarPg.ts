import { sql } from "drizzle-orm";
import { getDb } from "../db";

/**
 * Cria as tabelas no Postgres na primeira execução.
 * Idempotente: pode rodar em todo boot sem apagar dados.
 */
export async function garantirTabelasPostgres(): Promise<void> {
  const db: any = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "users" (
      "id" serial PRIMARY KEY,
      "openId" varchar(64) NOT NULL UNIQUE,
      "name" text,
      "email" varchar(320),
      "loginMethod" varchar(64),
      "role" varchar(16) NOT NULL DEFAULT 'user',
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now(),
      "lastSignedIn" timestamp NOT NULL DEFAULT now()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "postos" (
      "id" serial PRIMARY KEY,
      "nome" varchar(120) NOT NULL,
      "endereco" varchar(240),
      "ativo" boolean NOT NULL DEFAULT true,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "colaboradores" (
      "id" serial PRIMARY KEY,
      "nome" varchar(120) NOT NULL,
      "tipo" varchar(20) NOT NULL DEFAULT 'colaborador',
      "telefone" varchar(32),
      "valorHoraCentavos" integer NOT NULL DEFAULT 0,
      "ativo" boolean NOT NULL DEFAULT true,
      "createdAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "lancamentos" (
      "id" serial PRIMARY KEY,
      "colaboradorId" integer,
      "colaboradorNome" varchar(120) NOT NULL,
      "tipo" varchar(20) NOT NULL,
      "postoId" integer,
      "postoNome" varchar(120) NOT NULL,
      "data" date NOT NULL,
      "horaEntrada" varchar(5) NOT NULL,
      "horaSaida" varchar(5) NOT NULL,
      "intervaloMinutos" integer NOT NULL DEFAULT 0,
      "minutosTrabalhados" integer NOT NULL DEFAULT 0,
      "valorHoraCentavos" integer NOT NULL DEFAULT 0,
      "valorTotalCentavos" integer NOT NULL DEFAULT 0,
      "status" varchar(12) NOT NULL DEFAULT 'pendente',
      "observacao" text,
      "pagoEm" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT now(),
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "configuracoes" (
      "chave" varchar(64) PRIMARY KEY,
      "valor" text NOT NULL,
      "updatedAt" timestamp NOT NULL DEFAULT now()
    )
  `);

  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS "lancamentos_data_idx" ON "lancamentos" ("data")`
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS "lancamentos_status_idx" ON "lancamentos" ("status")`
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS "lancamentos_colaborador_idx" ON "lancamentos" ("colaboradorId")`
  );
}
