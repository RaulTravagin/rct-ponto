import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { parse as parseCookieHeader } from "cookie";
import { eq } from "drizzle-orm";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import { getDb } from "../db";
import { configuracoes, usandoPostgres } from "../ft/tabelas";

/** Nome próprio do cookie de sessão do painel (não usa o cookie da plataforma). */
export const ADMIN_COOKIE = "ft_admin_session";
const ADMIN_PIN_KEY = "admin_pin";
const ADMIN_SEGREDO_KEY = "admin_session_secret";
const PIN_PADRAO = process.env.ADMIN_PIN?.trim() || "123456";
const SESSAO_MS = 30 * 24 * 60 * 60 * 1000;

const hashPin = (pin: string, salt: string): string =>
  scryptSync(pin, salt, 32).toString("hex");

/**
 * Grava um par chave/valor em `configuracoes`. No Postgres o upsert usa
 * `onConflictDoUpdate`; no MySQL, `onDuplicateKeyUpdate`.
 */
async function salvarConfiguracao(
  db: any,
  chave: string,
  valor: string,
  sobrescrever: boolean
): Promise<void> {
  if (usandoPostgres) {
    const consulta = db.insert(configuracoes).values({ chave, valor });
    if (sobrescrever) {
      await consulta.onConflictDoUpdate({
        target: configuracoes.chave,
        set: { valor, updatedAt: new Date() },
      });
    } else {
      await consulta.onConflictDoNothing();
    }
    return;
  }
  await db
    .insert(configuracoes)
    .values({ chave, valor })
    .onDuplicateKeyUpdate({ set: sobrescrever ? { valor } : { chave } });
}

type PinRegistro = { salt: string; hash: string };

const parseRegistro = (valor: string | null | undefined): PinRegistro | null => {
  if (!valor) return null;
  const [salt, hash] = valor.split(":");
  if (!salt || !hash) return null;
  return { salt, hash };
};

/**
 * Segredo de assinatura da sessão: usa o segredo da plataforma quando existe e,
 * na ausência dele, um segredo aleatório persistido no banco (nunca um valor fixo).
 */
async function obterSegredo(): Promise<string> {
  const daPlataforma = process.env.MANUS_JWT_SECRET;
  if (daPlataforma && daPlataforma.length >= 16) {
    return `${daPlataforma}:ft-painel-admin`;
  }

  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  const ler = async () => {
    const linhas = await db
      .select()
      .from(configuracoes)
      .where(eq(configuracoes.chave, ADMIN_SEGREDO_KEY))
      .limit(1);
    return linhas[0]?.valor;
  };

  const existente = await ler();
  if (existente) return existente;

  const novo = randomBytes(48).toString("hex");
  await salvarConfiguracao(db, ADMIN_SEGREDO_KEY, novo, false);

  return (await ler()) ?? novo;
}

const chaveAssinatura = async () => new TextEncoder().encode(await obterSegredo());

/** Lê o PIN gravado; na primeira execução grava o PIN padrão. */
async function obterRegistroPin(): Promise<PinRegistro> {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  const linhas = await db
    .select()
    .from(configuracoes)
    .where(eq(configuracoes.chave, ADMIN_PIN_KEY))
    .limit(1);

  const existente = parseRegistro(linhas[0]?.valor);
  if (existente) return existente;

  const salt = randomBytes(16).toString("hex");
  const registro = { salt, hash: hashPin(PIN_PADRAO, salt) };
  await salvarConfiguracao(db, ADMIN_PIN_KEY, `${registro.salt}:${registro.hash}`, true);
  return registro;
}

export async function verificarPin(pin: string): Promise<boolean> {
  if (typeof pin !== "string" || pin.length === 0) return false;
  const registro = await obterRegistroPin();
  const tentativa = Buffer.from(hashPin(pin, registro.salt), "hex");
  const esperado = Buffer.from(registro.hash, "hex");
  if (tentativa.length !== esperado.length) return false;
  return timingSafeEqual(tentativa, esperado);
}

/** Avisa o painel quando a senha ainda é a padrão do sistema. */
export async function senhaPadraoAtiva(): Promise<boolean> {
  try {
    return await verificarPin(PIN_PADRAO);
  } catch {
    return false;
  }
}

export async function definirPin(novoPin: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const salt = randomBytes(16).toString("hex");
  const valor = `${salt}:${hashPin(novoPin, salt)}`;
  await salvarConfiguracao(db, ADMIN_PIN_KEY, valor, true);
}

export async function criarTokenAdmin(): Promise<string> {
  const agora = Date.now();
  return new SignJWT({ papel: "admin" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt(Math.floor(agora / 1000))
    .setExpirationTime(Math.floor((agora + SESSAO_MS) / 1000))
    .sign(await chaveAssinatura());
}

export async function tokenAdminValido(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, await chaveAssinatura(), {
      algorithms: ["HS256"],
    });
    return payload.papel === "admin";
  } catch {
    return false;
  }
}

export function lerCookieAdmin(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  const cookies = parseCookieHeader(header);
  return cookies[ADMIN_COOKIE];
}

export async function sessaoAdminValida(req: Request): Promise<boolean> {
  return tokenAdminValido(lerCookieAdmin(req));
}

export const opcoesCookieAdmin = () => ({
  httpOnly: true as const,
  path: "/",
  sameSite: "none" as const,
  secure: true as const,
  maxAge: SESSAO_MS,
});

export const MAX_AGE_ADMIN = SESSAO_MS;
