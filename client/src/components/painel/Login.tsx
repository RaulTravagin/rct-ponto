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
            className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Formulário
          </a>
        }
      />

      <main className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-12">
        <div className="w-full max-w-md">
          <div className="ficha overflow-hidden">
            <div className="hachura h-2 w-full" />
            <div className="p-7 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="rotulo">Acesso restrito</span>
                <span className="selo selo--pendente">Gestor</span>
              </div>

              <h1 className="titulo-industrial mt-4 text-4xl leading-none">
                Painel do
                <br />
                gestor
              </h1>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
                Informe a senha de acesso para conferir os lançamentos, corrigir
                valores e controlar os pagamentos.
              </p>

              <form
                className="mt-7 space-y-4"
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
                  <label htmlFor="senha" className="rotulo mb-1.5 flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5" /> Senha
                  </label>
                  <input
                    id="senha"
                    type="password"
                    inputMode="numeric"
                    autoComplete="current-password"
                    className={campoBase + " numero-ponto tracking-[0.3em]"}
                    placeholder="••••••"
                    value={senha}
                    onChange={evento => setSenha(evento.target.value)}
                  />
                </div>

                {erro && (
                  <p className="border-2 border-destructive/60 bg-destructive/10 px-3 py-2 text-[13px] font-medium text-destructive">
                    {erro}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={entrar.isPending}
                  className={botaoPrimario + " w-full"}
                >
                  <Lock className="h-4 w-4" />
                  {entrar.isPending ? "Verificando…" : "Entrar no painel"}
                </button>
              </form>
            </div>
            <div className="perfuracao h-4 w-full border-t-2 border-foreground/20" />
          </div>

          <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted-foreground">
            A sessão fica ativa por 30 dias neste dispositivo. Para trocar a senha,
            use a aba <strong>Ajustes</strong> depois de entrar.
          </p>
        </div>
      </main>
    </div>
  );
}
