import { useState } from "react";
import { BellRing, KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { botaoPrimario, campoBase } from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";

export function AbaAjustes() {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const alterar = trpc.painel.alterarSenha.useMutation({
    onSuccess: () => {
      setSenhaAtual("");
      setNovaSenha("");
      setConfirmacao("");
      toast.success("Senha alterada. Use a nova senha no próximo acesso.");
    },
    onError: falha => setErro(falha.message || "Não foi possível alterar a senha."),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="ficha">
        <div className="flex items-center gap-2 border-b-2 border-foreground/15 px-4 py-3">
          <KeyRound className="h-4 w-4" />
          <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.14em]">
            Senha do painel
          </h2>
        </div>

        <form
          className="space-y-3 p-4"
          onSubmit={evento => {
            evento.preventDefault();
            setErro(null);
            if (novaSenha.length < 4) {
              setErro("A nova senha precisa ter ao menos 4 caracteres.");
              return;
            }
            if (novaSenha !== confirmacao) {
              setErro("A confirmação não confere com a nova senha.");
              return;
            }
            alterar.mutate({ senhaAtual, novaSenha });
          }}
        >
          <div>
            <label className="rotulo mb-1 block" htmlFor="senha-atual">
              Senha atual
            </label>
            <input
              id="senha-atual"
              type="password"
              autoComplete="current-password"
              className={campoBase}
              value={senhaAtual}
              onChange={evento => setSenhaAtual(evento.target.value)}
            />
          </div>
          <div>
            <label className="rotulo mb-1 block" htmlFor="senha-nova">
              Nova senha
            </label>
            <input
              id="senha-nova"
              type="password"
              autoComplete="new-password"
              className={campoBase}
              value={novaSenha}
              onChange={evento => setNovaSenha(evento.target.value)}
            />
          </div>
          <div>
            <label className="rotulo mb-1 block" htmlFor="senha-confirma">
              Repetir a nova senha
            </label>
            <input
              id="senha-confirma"
              type="password"
              autoComplete="new-password"
              className={campoBase}
              value={confirmacao}
              onChange={evento => setConfirmacao(evento.target.value)}
            />
          </div>

          {erro && (
            <p className="border-2 border-destructive/60 bg-destructive/10 px-3 py-2 text-[12.5px] font-medium text-destructive">
              {erro}
            </p>
          )}

          <button type="submit" className={botaoPrimario + " w-full"} disabled={alterar.isPending}>
            <ShieldCheck className="h-4 w-4" />
            {alterar.isPending ? "Salvando…" : "Alterar senha"}
          </button>

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            A senha inicial do sistema é <strong>123456</strong>. Se você ainda não
            trocou, faça isso agora: o painel mostra valores e pagamentos de toda a
            equipe.
          </p>
        </form>
      </section>

      <section className="ficha">
        <div className="flex items-center gap-2 border-b-2 border-foreground/15 px-4 py-3">
          <BellRing className="h-4 w-4" />
          <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.14em]">
            Como o sistema funciona
          </h2>
        </div>
        <div className="space-y-4 p-4 text-[13px] leading-relaxed text-muted-foreground">
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
              Link do colaborador
            </p>
            <p className="mt-0.5">
              Envie o endereço da página inicial para a equipe. Qualquer pessoa com o
              link pode lançar uma FT, sem cadastro de usuário.
            </p>
          </div>
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
              Aviso de novo lançamento
            </p>
            <p className="mt-0.5">
              Cada envio gera uma notificação para o responsável do projeto, com nome,
              posto, data, horários e horas.
            </p>
          </div>
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
              Conferência e pagamento
            </p>
            <p className="mt-0.5">
              Todo lançamento nasce como <strong>pendente</strong>. Ao corrigir os
              valores, marque como pago — individualmente ou em lote, pela seleção na
              tabela.
            </p>
          </div>
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
              Exportação
            </p>
            <p className="mt-0.5">
              O CSV respeita os filtros ativos e abre direto no Excel, com valores em
              formato brasileiro.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
