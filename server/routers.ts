import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { HORARIO_REGEX, calcularMinutos, formatarHoras, formatarMoeda } from "../shared/ft";
import {
  ADMIN_COOKIE,
  criarTokenAdmin,
  definirPin,
  opcoesCookieAdmin,
  senhaPadraoAtiva,
  sessaoAdminValida,
  verificarPin,
} from "./_core/adminAuth";
import { notifyOwner } from "./_core/notification";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import * as repo from "./ft/repo";

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const dataISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine(valor => {
    const ano = Number(valor.slice(0, 4));
    return ano >= 2000 && ano <= 2100;
  }, "Data fora do intervalo permitido");
const horario = z.string().regex(HORARIO_REGEX, "Use o formato HH:MM");

const filtrosSchema = z.object({
  dataInicio: dataISO.optional(),
  dataFim: dataISO.optional(),
  postoId: z.number().int().positive().optional(),
  colaboradorId: z.number().int().positive().optional(),
  tipo: z.enum(["ft", "freelancer"]).optional(),
  status: z.enum(["pendente", "pago"]).optional(),
  busca: z.string().trim().max(120).optional(),
});

/** Procedimento que exige sessão válida do painel (cookie próprio). */
const painelProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const autorizado = await sessaoAdminValida(ctx.req);
  if (!autorizado) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Sessão do painel expirada. Entre com a senha novamente.",
    });
  }
  return next({ ctx });
});

const tentativasLogin = new Map<string, { total: number; bloqueadoAte: number }>();
const MAX_TENTATIVAS = 8;
const JANELA_BLOQUEIO_MS = 10 * 60 * 1000;

function chaveTentativa(ip: string | undefined) {
  return ip || "desconhecido";
}

function registrarFalha(ip: string) {
  const chave = chaveTentativa(ip);
  const agora = Date.now();
  const atual = tentativasLogin.get(chave);
  const vencido = !atual || (atual.bloqueadoAte > 0 && atual.bloqueadoAte <= agora);
  const base = vencido ? { total: 0, bloqueadoAte: 0 } : atual;
  const total = base.total + 1;

  tentativasLogin.set(chave, {
    total,
    bloqueadoAte:
      total >= MAX_TENTATIVAS ? agora + JANELA_BLOQUEIO_MS : base.bloqueadoAte,
  });

  // Evita crescimento indefinido do mapa em execuções longas.
  if (tentativasLogin.size > 200) {
    for (const [chaveAntiga, registro] of tentativasLogin) {
      if (registro.bloqueadoAte > 0 && registro.bloqueadoAte <= agora) {
        tentativasLogin.delete(chaveAntiga);
      }
    }
  }
}

function limparTentativas(ip: string) {
  tentativasLogin.delete(chaveTentativa(ip));
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  /** Rotas abertas: formulário de lançamento usado pelos colaboradores. */
  publico: router({
    opcoes: publicProcedure.query(async () => {
      const [listaPostos, listaColaboradores] = await Promise.all([
        repo.listarPostos(false),
        repo.listarColaboradores(false),
      ]);
      return {
        postos: listaPostos.map(posto => ({ id: posto.id, nome: posto.nome })),
        colaboradores: listaColaboradores.map(colaborador => ({
          id: colaborador.id,
          nome: colaborador.nome,
          tipo: colaborador.tipo,
        })),
      };
    }),

    criarLancamento: publicProcedure
      .input(
        z.object({
          colaboradorId: z.number().int().positive().nullable().optional(),
          colaboradorNome: texto(2, 120),
          tipo: z.enum(["ft", "freelancer"]),
          postoId: z.number().int().positive().nullable().optional(),
          postoNome: texto(2, 120),
          data: dataISO,
          horaEntrada: horario,
          horaSaida: horario,
          intervaloMinutos: z.number().int().min(0).max(600).default(0),
          observacao: z.string().trim().max(500).optional().nullable(),
        })
      )
      .mutation(async ({ input }) => {
        const minutos = calcularMinutos(input.horaEntrada, input.horaSaida, input.intervaloMinutos);
        if (minutos <= 0) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "O horário de saída precisa ser diferente do horário de chegada.",
          });
        }

        const lancamento = await repo.criarLancamento({
          colaboradorId: input.colaboradorId ?? null,
          colaboradorNome: input.colaboradorNome,
          tipo: input.tipo,
          postoId: input.postoId ?? null,
          postoNome: input.postoNome,
          data: input.data,
          horaEntrada: input.horaEntrada,
          horaSaida: input.horaSaida,
          intervaloMinutos: input.intervaloMinutos,
          observacao: input.observacao ?? null,
        });

        const titulo = `Novo lançamento: ${lancamento.colaboradorNome} (${
          lancamento.tipo === "ft" ? "FT" : "Freelancer"
        })`;
        const conteudo = [
          `Colaborador: ${lancamento.colaboradorNome}`,
          `Tipo: ${lancamento.tipo === "ft" ? "FT (folga trabalhada)" : "Diária de freelancer"}`,
          `Posto: ${lancamento.postoNome}`,
          `Data: ${lancamento.data}`,
          `Horário: ${lancamento.horaEntrada} às ${lancamento.horaSaida}`,
          `Horas: ${formatarHoras(lancamento.minutosTrabalhados)}`,
          `Valor: ${formatarMoeda(lancamento.valorTotalCentavos)}`,
        ].join("\n");

        try {
          await notifyOwner({ title: titulo, content: conteudo });
        } catch (erro) {
          console.warn("[FT] Falha ao notificar o responsável:", erro);
        }

        // O comprovante do colaborador mostra apenas as horas: valores ficam no painel.
        return {
          id: lancamento.id,
          minutosTrabalhados: lancamento.minutosTrabalhados,
        };
      }),
  }),

  /** Rotas do painel administrativo. */
  painel: router({
    sessao: publicProcedure.query(async ({ ctx }) => {
      const autenticado = await sessaoAdminValida(ctx.req);
      return {
        autenticado,
        senhaPadrao: autenticado ? await senhaPadraoAtiva() : false,
      };
    }),

    entrar: publicProcedure
      .input(z.object({ senha: z.string().min(1).max(64) }))
      .mutation(async ({ input, ctx }) => {
        const ip = ctx.req.ip;
        const registro = tentativasLogin.get(chaveTentativa(ip));
        if (registro && registro.bloqueadoAte > Date.now()) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
          });
        }

        const ok = await verificarPin(input.senha);
        if (!ok) {
          registrarFalha(ip ?? "");
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Senha incorreta." });
        }

        limparTentativas(ip ?? "");
        const token = await criarTokenAdmin();
        ctx.res.cookie(ADMIN_COOKIE, token, opcoesCookieAdmin());
        return { autenticado: true };
      }),

    sair: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(ADMIN_COOKIE, { path: "/", sameSite: "none", secure: true, maxAge: -1 });
      return { autenticado: false };
    }),

    alterarSenha: painelProcedure
      .input(
        z.object({
          senhaAtual: z.string().min(1).max(64),
          novaSenha: z.string().min(4, "Use ao menos 4 caracteres").max(64),
        })
      )
      .mutation(async ({ input }) => {
        const ok = await verificarPin(input.senhaAtual);
        if (!ok) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Senha atual incorreta." });
        }
        await definirPin(input.novaSenha);
        return { ok: true };
      }),

    listar: painelProcedure.input(filtrosSchema).query(async ({ input }) => {
      const linhas = await repo.listarLancamentos(input);
      return {
        lancamentos: linhas,
        totais: repo.calcularTotais(linhas),
        resumo: repo.resumir(linhas),
      };
    }),

    atualizar: painelProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          colaboradorId: z.number().int().positive().nullable().optional(),
          colaboradorNome: texto(2, 120).optional(),
          tipo: z.enum(["ft", "freelancer"]).optional(),
          postoId: z.number().int().positive().nullable().optional(),
          postoNome: texto(2, 120).optional(),
          data: dataISO.optional(),
          horaEntrada: horario.optional(),
          horaSaida: horario.optional(),
          intervaloMinutos: z.number().int().min(0).max(600).optional(),
          valorHoraCentavos: z.number().int().min(0).max(100_000_00).optional(),
          valorTotalCentavos: z.number().int().min(0).max(1_000_000_00).nullable().optional(),
          status: z.enum(["pendente", "pago"]).optional(),
          observacao: z.string().trim().max(500).nullable().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const atualizado = await repo.atualizarLancamento(input);
        return atualizado;
      }),

    excluir: painelProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ input }) => {
        await repo.excluirLancamento(input.id);
        return { ok: true };
      }),

    marcarPagamento: painelProcedure
      .input(
        z.object({
          ids: z.array(z.number().int().positive()).min(1).max(500),
          status: z.enum(["pendente", "pago"]),
        })
      )
      .mutation(async ({ input }) => {
        const afetados = await repo.marcarPagamento(input.ids, input.status);
        return { afetados };
      }),

    postos: router({
      listar: painelProcedure
        .input(z.object({ incluirInativos: z.boolean().optional() }).optional())
        .query(({ input }) => repo.listarPostos(input?.incluirInativos ?? true)),
      criar: painelProcedure
        .input(z.object({ nome: texto(2, 120), endereco: z.string().trim().max(240).optional() }))
        .mutation(({ input }) => repo.criarPosto(input)),
      atualizar: painelProcedure
        .input(
          z.object({
            id: z.number().int().positive(),
            nome: texto(2, 120).optional(),
            endereco: z.string().trim().max(240).nullable().optional(),
            ativo: z.boolean().optional(),
          })
        )
        .mutation(({ input }) => repo.atualizarPosto(input)),
      excluir: painelProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(async ({ input }) => {
          await repo.excluirPosto(input.id);
          return { ok: true };
        }),
    }),

    colaboradores: router({
      listar: painelProcedure
        .input(z.object({ incluirInativos: z.boolean().optional() }).optional())
        .query(({ input }) => repo.listarColaboradores(input?.incluirInativos ?? true)),
      criar: painelProcedure
        .input(
          z.object({
            nome: texto(2, 120),
            tipo: z.enum(["colaborador", "freelancer"]),
            telefone: z.string().trim().max(32).optional(),
            valorHoraCentavos: z.number().int().min(0).max(100_000_00).optional(),
          })
        )
        .mutation(({ input }) => repo.criarColaborador(input)),
      atualizar: painelProcedure
        .input(
          z.object({
            id: z.number().int().positive(),
            nome: texto(2, 120).optional(),
            tipo: z.enum(["colaborador", "freelancer"]).optional(),
            telefone: z.string().trim().max(32).nullable().optional(),
            valorHoraCentavos: z.number().int().min(0).max(100_000_00).optional(),
            ativo: z.boolean().optional(),
          })
        )
        .mutation(({ input }) => repo.atualizarColaborador(input)),
      excluir: painelProcedure
        .input(z.object({ id: z.number().int().positive() }))
        .mutation(async ({ input }) => {
          await repo.excluirColaborador(input.id);
          return { ok: true };
        }),
    }),
  }),
});

export type AppRouter = typeof appRouter;
