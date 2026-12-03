import { useEffect, useState } from "react";
import { AlertTriangle, BarChart3, ClipboardList, LogOut, Settings2, Users } from "lucide-react";
import { Cabecalho } from "@/components/ft/Marca";
import { AbaLancamentos } from "@/components/painel/AbaLancamentos";
import { AbaResumo } from "@/components/painel/AbaResumo";
import { AbaCadastros } from "@/components/painel/AbaCadastros";
import { AbaAjustes } from "@/components/painel/AbaAjustes";
import { LoginPainel } from "@/components/painel/Login";
import { botaoSecundario } from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import { limitesMes, type Filtros } from "@/lib/tipos";

type Aba = "lancamentos" | "resumo" | "cadastros" | "ajustes";

const ABAS: { id: Aba; rotulo: string; icone: typeof ClipboardList }[] = [
  { id: "lancamentos", rotulo: "Lançamentos", icone: ClipboardList },
  { id: "resumo", rotulo: "Resumo", icone: BarChart3 },
  { id: "cadastros", rotulo: "Cadastros", icone: Users },
  { id: "ajustes", rotulo: "Ajustes", icone: Settings2 },
];

export default function Painel() {
  usarTituloDoPainel();
  const sessao = trpc.painel.sessao.useQuery();

  if (sessao.isLoading) {
    return (
      <div className="min-h-screen">
        <Cabecalho />
        <div className="container py-16">
          <div className="h-6 w-40 animate-pulse bg-muted" />
          <div className="mt-4 h-40 w-full animate-pulse bg-muted/70" />
        </div>
      </div>
    );
  }

  if (!sessao.data?.autenticado) return <LoginPainel />;
  return <PainelConteudo />;
}

function usarTituloDoPainel() {
  useEffect(() => {
    const tituloAnterior = document.title;
    document.title = "RCT Ponto — Painel do gestor";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.title = tituloAnterior;
      meta.remove();
    };
  }, []);
}

function PainelConteudo() {
  const utils = trpc.useUtils();
  const [aba, setAba] = useState<Aba>("lancamentos");
  const [filtros, setFiltros] = useState<Filtros>({ ...limitesMes(0) });

  const sessao = trpc.painel.sessao.useQuery();
  const lista = trpc.painel.listar.useQuery(filtros);
  const postos = trpc.painel.postos.listar.useQuery({ incluirInativos: true });
  const colaboradores = trpc.painel.colaboradores.listar.useQuery({
    incluirInativos: true,
  });

  const sair = trpc.painel.sair.useMutation({
    onSuccess: async () => {
      await utils.painel.sessao.invalidate();
    },
  });

  if (lista.error?.data?.code === "UNAUTHORIZED") {
    return <LoginPainel />;
  }

  const totais = lista.data?.totais;
  const resumo = lista.data?.resumo;

  return (
    <div className="min-h-screen pb-16">
      <Cabecalho
        acao={
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="hidden text-[13px] font-medium text-muted-foreground hover:text-foreground sm:block"
            >
              Formulário
            </a>
            <button
              type="button"
              className={botaoSecundario}
              onClick={() => sair.mutate()}
              disabled={sair.isPending}
            >
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        }
      />

      <div className="border-b border-border bg-card">
        <div className="container flex items-center justify-between gap-4 py-5">
          <div>
            <p className="text-[12px] font-medium text-muted-foreground">
              Painel do gestor
            </p>
            <h1 className="mt-0.5 text-[24px] font-bold tracking-tight sm:text-[28px]">
              Controle de plantões
            </h1>
          </div>
          {totais && (
            <div className="rounded-xl bg-accent px-3.5 py-2 text-right">
              <p className="text-[11.5px] font-medium text-[#6b4e00]">Em aberto</p>
              <p
                className={
                  "numero-ponto text-[19px] font-bold tracking-tight sm:text-[21px] " +
                  (totais.pendente > 0 ? "text-[#6b4e00]" : "text-[#8a7a4d]")
                }
              >
                {(totais.pendente / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </p>
            </div>
          )}
        </div>
      </div>

      {sessao.data?.senhaPadrao && (
        <div className="border-b border-[#E8B23A] bg-[#E8B23A]/20">
          <div className="container flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5 text-[12.5px]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#8A5A00]" />
            <span className="font-semibold">O painel ainda usa a senha inicial.</span>
            <span className="text-muted-foreground">
              Troque por uma senha só sua para proteger os valores da equipe.
            </span>
            <button
              type="button"
              className="ml-auto text-[12.5px] font-semibold underline underline-offset-2 hover:text-foreground"
              onClick={() => setAba("ajustes")}
            >
              Trocar agora
            </button>
          </div>
        </div>
      )}

      <nav className="border-b border-border bg-card">
        <div className="container flex gap-1.5 overflow-x-auto py-2">
          {ABAS.map(item => {
            const Icone = item.icone;
            const ativa = aba === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAba(item.id)}
                className={
                  "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors " +
                  (ativa
                    ? "bg-foreground text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground")
                }
              >
                <Icone className="h-4 w-4" />
                {item.rotulo}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="container pt-6">
        {aba === "lancamentos" && (
          <AbaLancamentos
            lancamentos={lista.data?.lancamentos ?? []}
            totais={
              totais ?? {
                quantidade: 0,
                minutos: 0,
                valor: 0,
                pendente: 0,
                pago: 0,
                pendenteMinutos: 0,
                pagoMinutos: 0,
              }
            }
            carregando={lista.isFetching}
            filtros={filtros}
            setFiltros={setFiltros}
            postos={postos.data ?? []}
            colaboradores={colaboradores.data ?? []}
            aoAbrirCadastros={() => setAba("cadastros")}
          />
        )}

        {aba === "resumo" && resumo && totais && (
          <AbaResumo
            resumo={resumo}
            totais={totais}
            filtros={filtros}
            carregando={lista.isFetching}
          />
        )}

        {aba === "resumo" && !resumo && (
          <p className="py-16 text-center text-[13px] text-muted-foreground">
            Carregando resumo…
          </p>
        )}

        {aba === "cadastros" && <AbaCadastros />}
        {aba === "ajustes" && <AbaAjustes />}
      </main>
    </div>
  );
}
