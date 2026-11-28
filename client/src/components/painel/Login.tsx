import { useState } from "react";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import { Cabecalho } from "@/components/ft/Marca";
import { botaoPrimario, campoBase } from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";

export function LoginPainel() {
  const utils = trpc.useUtils();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const entrar = trpc.painel.entrar.useMutation({
    onSuccess: async () => {
      await utils.painel.sessao.invalidate();
      await utils.painel.listar.invalidate();
    },
    onError: falha => setErro(falha.message || "Não foi possível entrar."),
  });

  return (
    <div className="min-h-screen">
      <Cabecalho
        acao={
          <a
            href="/"
            className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Formulário
          </a>
        }
      />

      <main className="container flex min-h-[calc(100vh-60px)] items-center justify-center py-12">
        <div className="w-full max-w-sm">
          <div className="ficha p-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11.5px] font-medium text-[#6b4e00]">
              <Lock className="h-3 w-3" /> Acesso restrito
            </span>

            <h1 className="mt-4 text-[26px] font-bold tracking-tight">
              Painel do gestor
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
              Informe a senha para conferir os lançamentos, corrigir valores e
              controlar os pagamentos.
            </p>

            <form
              className="mt-6 space-y-4"
              onSubmit={evento => {
                evento.preventDefault();
                setErro(null);
                if (!senha) {
                  setErro("Digite a senha.");
                  return;
                }
                entrar.mutate({ senha });
              }}
            >
              <div>
                <label
                  htmlFor="senha"
                  className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-foreground"
                >
                  <KeyRound className="h-3.5 w-3.5 text-muted-foreground" /> Senha
                </label>
                <input
                  id="senha"
                  type="password"
                  autoComplete="current-password"
                  className={campoBase + " numero-ponto"}
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={evento => setSenha(evento.target.value)}
                />
              </div>

              {erro && (
                <p className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-[13px] font-medium text-destructive">
                  {erro}
                </p>
              )}

              <button
                type="submit"
                disabled={entrar.isPending}
                className={botaoPrimario + " h-11 w-full"}
              >
                <Lock className="h-4 w-4" />
                {entrar.isPending ? "Verificando…" : "Entrar no painel"}
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted-foreground">
            A sessão fica ativa por 30 dias neste dispositivo. Para trocar a senha,
            use a aba <strong className="font-semibold text-foreground">Ajustes</strong>{" "}
            depois de entrar.
          </p>
        </div>
      </main>
    </div>
  );
}
