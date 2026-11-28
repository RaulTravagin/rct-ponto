import { useState } from "react";
import { BarChart3, ClipboardList, LogOut, Settings2, Users } from "lucide-react";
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

function PainelConteudo() {
  const utils = trpc.useUtils();
  const [aba, setAba] = useState<Aba>("lancamentos");
  const [filtros, setFiltros] = useState<Filtros>({ ...limitesMes(0) });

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
              className="hidden font-display text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground sm:block"
            >
              Formulário
            </a>
            <button
              type="button"
              className={botaoSecundario}
              onClick={() => sair.mutate()}
              disabled={sair.isPending}
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </div>
        }
      />

      <div className="border-b-2 border-foreground/85 bg-card">
        <div className="container flex items-center justify-between gap-4 py-4">
          <div>
            <p className="rotulo">Painel do gestor</p>
            <h1 className="titulo-industrial mt-1 text-2xl sm:text-3xl">
              Controle de FTs
            </h1>
          </div>
          {totais && (
            <div className="text-right">
              <p className="rotulo">Em aberto</p>
              <p className="numero-ponto titulo-industrial text-xl text-[#A93B2B] sm:text-2xl">
                {(totais.pendente / 100).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </p>
            </div>
          )}
        </div>
      </div>

      <nav className="border-b-2 border-foreground/15 bg-card">
        <div className="container flex gap-1 overflow-x-auto">
          {ABAS.map(item => {
            const Icone = item.icone;
            const ativa = aba === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAba(item.id)}
                className={
                  "flex items-center gap-2 whitespace-nowrap border-b-4 px-3 py-3 font-display text-[11.5px] font-bold uppercase tracking-[0.12em] transition-colors " +
                  (ativa
                    ? "border-secondary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground")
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
