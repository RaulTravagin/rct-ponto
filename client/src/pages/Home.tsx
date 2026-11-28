import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  TriangleAlert,
  User,
} from "lucide-react";
import { Cabecalho } from "@/components/ft/Marca";
import {
  botaoPrimario,
  botaoSecundario,
  campoBase,
} from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import {
  calcularMinutos,
  calcularValorTotal,
  dataParaInput,
  formatarHoras,
  formatarMoeda,
} from "@shared/ft";

type Resultado = {
  id: number;
  minutosTrabalhados: number;
  valorTotalCentavos: number;
  valorHoraCentavos: number;
};

const normalizar = (valor: string) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

export default function Home() {
  const opcoes = trpc.publico.opcoes.useQuery();
  const criar = trpc.publico.criarLancamento.useMutation();

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<"ft" | "freelancer">("ft");
  const [posto, setPosto] = useState<string>("");
  const [postoOutro, setPostoOutro] = useState("");
  const [data, setData] = useState(dataParaInput());
  const [entrada, setEntrada] = useState("");
  const [saida, setSaida] = useState("");
  const [intervalo, setIntervalo] = useState("");
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const colaborador = useMemo(() => {
    const lista = opcoes.data?.colaboradores ?? [];
    const alvo = normalizar(nome);
    if (alvo.length < 3) return undefined;
    return lista.find(item => normalizar(item.nome) === alvo);
  }, [nome, opcoes.data?.colaboradores]);

  const minutos = calcularMinutos(entrada, saida, Number(intervalo) || 0);
  const valorEstimado = colaborador
    ? calcularValorTotal(minutos, colaborador.valorHoraCentavos)
    : 0;

  const nomePosto =
    posto === "outro"
      ? postoOutro
      : opcoes.data?.postos.find(item => String(item.id) === posto)?.nome ?? "";

  function limpar() {
    setNome("");
    setTipo("ft");
    setPosto("");
    setPostoOutro("");
    setData(dataParaInput());
    setEntrada("");
    setSaida("");
    setIntervalo("");
    setObservacao("");
    setErro(null);
    setResultado(null);
  }

  async function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro(null);

    if (nome.trim().length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }
    if (!nomePosto.trim()) {
      setErro("Escolha o posto em que você trabalhou.");
      return;
    }
    if (!data) {
      setErro("Informe a data da FT.");
      return;
    }
    if (!entrada || !saida) {
      setErro("Informe o horário de chegada e o de saída.");
      return;
    }
    if (minutos <= 0) {
      setErro("O horário de saída precisa ser diferente do horário de chegada.");
      return;
    }

    try {
      const resposta = await criar.mutateAsync({
        colaboradorId: colaborador?.id ?? null,
        colaboradorNome: nome.trim(),
        tipo,
        postoId: posto === "outro" ? null : Number(posto),
        postoNome: nomePosto.trim(),
        data,
        horaEntrada: entrada,
        horaSaida: saida,
        intervaloMinutos: Number(intervalo) || 0,
        observacao: observacao.trim() || null,
      });
      setResultado(resposta);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (falha) {
      setErro(
        falha instanceof Error && falha.message
          ? falha.message
          : "Não foi possível registrar agora. Tente novamente."
      );
    }
  }

  return (
    <div className="min-h-screen">
      <Cabecalho
        acao={
          <a
            href="/painel"
            className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
          >
            Painel do gestor
          </a>
        }
      />

      <main className="container pb-16 pt-8 sm:pt-12">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <section>
            <p className="rotulo mb-3 flex items-center gap-2">
              <span className="inline-block h-2 w-8 bg-secondary" />
              Lançamento do colaborador
            </p>
            <h1 className="titulo-industrial text-[42px] leading-[0.9] sm:text-[58px]">
              Bata o ponto
              <br />
              da sua <span className="relative inline-block">FT</span>
              <span className="ml-1 inline-block h-3 w-3 bg-secondary align-baseline" />
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              Registre a folga trabalhada ou a diária de freelancer em menos de um
              minuto. Informe o posto, o dia e os horários — as horas são calculadas
              na hora.
            </p>

            {resultado ? (
              <div className="ficha mt-8 overflow-hidden">
                <div className="hachura h-2 w-full" />
                <div className="p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="rotulo">Comprovante de lançamento</p>
                      <h2 className="titulo-industrial mt-2 text-3xl">
                        Registrado
                      </h2>
                    </div>
                    <span className="selo selo--pago">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Nº {resultado.id}
                    </span>
                  </div>

                  <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    <Linha rotulo="Colaborador" valor={nome} />
                    <Linha
                      rotulo="Tipo"
                      valor={tipo === "ft" ? "FT (folga trabalhada)" : "Freelancer"}
                    />
                    <Linha rotulo="Posto" valor={nomePosto} />
                    <Linha rotulo="Data" valor={data.split("-").reverse().join("/")} />
                    <Linha rotulo="Chegada" valor={entrada} />
                    <Linha rotulo="Saída" valor={saida} />
                  </dl>

                  <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t-2 border-dashed border-foreground/25 pt-5">
                    <div>
                      <p className="rotulo">Horas trabalhadas</p>
                      <p className="numero-ponto titulo-industrial text-4xl">
                        {formatarHoras(resultado.minutosTrabalhados)}
                      </p>
                    </div>
                    {resultado.valorTotalCentavos > 0 && (
                      <div className="text-right">
                        <p className="rotulo">Valor calculado</p>
                        <p className="numero-ponto titulo-industrial text-2xl">
                          {formatarMoeda(resultado.valorTotalCentavos)}
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="mt-6 text-[13px] leading-relaxed text-muted-foreground">
                    O gestor recebeu o aviso e vai conferir o lançamento no painel.
                    O pagamento aparece como <strong>pendente</strong> até ser
                    marcado como pago.
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={limpar} className={botaoPrimario}>
                      Lançar outra FT
                    </button>
                    <a href="/painel" className={botaoSecundario}>
                      Ir para o painel
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={enviar} className="ficha mt-8 overflow-hidden">
                <div className="flex items-center justify-between border-b-2 border-foreground bg-muted/60 px-5 py-3">
                  <span className="rotulo !text-foreground">Ficha de lançamento</span>
                  <span className="numero-ponto text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    {data.split("-").reverse().join("/")}
                  </span>
                </div>

                <div className="space-y-5 p-5 sm:p-7">
                  <div>
                    <label htmlFor="nome" className="rotulo mb-1.5 block">
                      Seu nome
                    </label>
                    <input
                      id="nome"
                      className={campoBase}
                      placeholder="Ex.: Maria Aparecida Souza"
                      value={nome}
                      onChange={evento => setNome(evento.target.value)}
                      list="lista-colaboradores"
                      autoComplete="off"
                    />
                    <datalist id="lista-colaboradores">
                      {(opcoes.data?.colaboradores ?? []).map(item => (
                        <option key={item.id} value={item.nome} />
                      ))}
                    </datalist>
                    {colaborador && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#2F6B4F]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cadastro encontrado ({colaborador.tipo === "freelancer" ? "freelancer" : "colaborador"})
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="rotulo mb-1.5 block">Tipo de lançamento</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTipo("ft")}
                        className={
                          "border-2 px-3 py-3 text-left transition-colors " +
                          (tipo === "ft"
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-foreground/20 bg-card hover:border-foreground/50")
                        }
                      >
                        <span className="font-display block text-[13px] font-bold uppercase tracking-[0.1em]">
                          FT
                        </span>
                        <span
                          className={
                            "mt-0.5 block text-[11px] " +
                            (tipo === "ft" ? "text-primary-foreground/70" : "text-muted-foreground")
                          }
                        >
                          Folga trabalhada
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTipo("freelancer")}
                        className={
                          "border-2 px-3 py-3 text-left transition-colors " +
                          (tipo === "freelancer"
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-foreground/20 bg-card hover:border-foreground/50")
                        }
                      >
                        <span className="font-display block text-[13px] font-bold uppercase tracking-[0.1em]">
                          Freelancer
                        </span>
                        <span
                          className={
                            "mt-0.5 block text-[11px] " +
                            (tipo === "freelancer"
                              ? "text-primary-foreground/70"
                              : "text-muted-foreground")
                          }
                        >
                          Diária avulsa
                        </span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="posto" className="rotulo mb-1.5 block">
                      Posto em que trabalhou
                    </label>
                    <select
                      id="posto"
                      className={campoBase}
                      value={posto}
                      onChange={evento => setPosto(evento.target.value)}
                    >
                      <option value="">Selecione o posto…</option>
                      {(opcoes.data?.postos ?? []).map(item => (
                        <option key={item.id} value={item.id}>
                          {item.nome}
                        </option>
                      ))}
                      <option value="outro">Outro posto (digitar)</option>
                    </select>
                    {posto === "outro" && (
                      <input
                        className={campoBase + " mt-2"}
                        placeholder="Nome do posto"
                        value={postoOutro}
                        onChange={evento => setPostoOutro(evento.target.value)}
                      />
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="data" className="rotulo mb-1.5 block">
                        Data
                      </label>
                      <input
                        id="data"
                        type="date"
                        className={campoBase}
                        value={data}
                        onChange={evento => setData(evento.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="intervalo" className="rotulo mb-1.5 block">
                        Intervalo (min)
                      </label>
                      <input
                        id="intervalo"
                        type="number"
                        min={0}
                        max={600}
                        step={5}
                        placeholder="0"
                        className={campoBase}
                        value={intervalo}
                        onChange={evento => setIntervalo(evento.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
                    <div>
                      <label htmlFor="entrada" className="rotulo mb-1.5 block">
                        Chegada
                      </label>
                      <input
                        id="entrada"
                        type="time"
                        className={campoBase + " numero-ponto text-lg"}
                        value={entrada}
                        onChange={evento => setEntrada(evento.target.value)}
                      />
                    </div>
                    <ArrowRight className="mb-3.5 h-5 w-5 text-muted-foreground" />
                    <div>
                      <label htmlFor="saida" className="rotulo mb-1.5 block">
                        Saída
                      </label>
                      <input
                        id="saida"
                        type="time"
                        className={campoBase + " numero-ponto text-lg"}
                        value={saida}
                        onChange={evento => setSaida(evento.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="observacao" className="rotulo mb-1.5 block">
                      Observação (opcional)
                    </label>
                    <textarea
                      id="observacao"
                      rows={2}
                      className={campoBase + " resize-none"}
                      placeholder="Ex.: cobri a portaria 2 no turno da noite"
                      value={observacao}
                      onChange={evento => setObservacao(evento.target.value)}
                    />
                  </div>

                  {erro && (
                    <div className="flex items-start gap-2 border-2 border-destructive/60 bg-destructive/10 px-3 py-2.5 text-[13px] font-medium text-destructive">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{erro}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={criar.isPending}
                    className={botaoPrimario + " w-full py-4 text-sm"}
                  >
                    {criar.isPending ? "Registrando…" : "Registrar lançamento"}
                    {!criar.isPending && <ArrowRight className="h-4 w-4" />}
                  </button>
                  <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                    Confira os horários antes de enviar. Depois do envio, só o gestor
                    pode corrigir os valores.
                  </p>
                </div>
              </form>
            )}
          </section>

          <aside className="lg:pt-16">
            <div className="ficha sticky top-6 overflow-hidden">
              <div className="perfuracao h-5 w-full border-b-2 border-foreground/20" />
              <div className="border-b-2 border-foreground bg-primary px-5 py-4 text-primary-foreground">
                <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] opacity-70">
                  Cartão de ponto
                </p>
                <p className="numero-ponto mt-1 text-2xl font-semibold">
                  {data.split("-").reverse().join("/")}
                </p>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-start gap-3">
                  <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="rotulo">Colaborador</p>
                    <p className="truncate text-[15px] font-semibold">
                      {nome.trim() || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="rotulo">Posto</p>
                    <p className="truncate text-[15px] font-semibold">
                      {nomePosto || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="rotulo">Jornada</p>
                    <p className="numero-ponto text-[15px] font-semibold">
                      {entrada || "--:--"} <span className="text-muted-foreground">→</span>{" "}
                      {saida || "--:--"}
                    </p>
                  </div>
                </div>

                <div className="border-t-2 border-dashed border-foreground/25 pt-4">
                  <p className="rotulo">Horas trabalhadas</p>
                  <p className="numero-ponto titulo-industrial mt-1 text-[46px] leading-none">
                    <span className={minutos > 0 ? "" : "text-muted-foreground/35"}>{minutos > 0 ? formatarHoras(minutos) : "0h00"}</span>
                  </p>
                  {Number(intervalo) > 0 && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      já descontando {intervalo} min de intervalo
                    </p>
                  )}
                </div>

                {valorEstimado > 0 && (
                  <div className="flex items-baseline justify-between border-t border-border pt-3">
                    <span className="rotulo">Valor estimado</span>
                    <span className="numero-ponto text-lg font-semibold">
                      {formatarMoeda(valorEstimado)}
                    </span>
                  </div>
                )}
              </div>

              <div className="hachura h-2 w-full" />
            </div>

            <div className="mt-6 space-y-4 border-l-4 border-secondary pl-4">
              <Passo numero="1" titulo="Preencha a ficha">
                Nome, posto, data e horários. Se você já tem cadastro, o valor da hora
                entra automaticamente.
              </Passo>
              <Passo numero="2" titulo="Confira as horas">
                O cálculo aparece no cartão ao lado, já descontando o intervalo.
              </Passo>
              <Passo numero="3" titulo="Aguarde a conferência">
                O gestor recebe o aviso na hora e libera o pagamento no painel.
              </Passo>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t-2 border-foreground/80 bg-card">
        <div className="container flex flex-col gap-2 py-6 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5" />
            Ponto FT — controle interno de folgas trabalhadas e freelancers
          </p>
          <a href="/painel" className="font-semibold hover:text-foreground">
            Acesso do gestor →
          </a>
        </div>
      </footer>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="rotulo">{rotulo}</dt>
      <dd className="mt-0.5 truncate text-[15px] font-semibold">{valor || "—"}</dd>
    </div>
  );
}

function Passo({
  numero,
  titulo,
  children,
}: {
  numero: string;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="numero-ponto flex h-6 w-6 shrink-0 items-center justify-center border-2 border-foreground text-[11px] font-bold">
        {numero}
      </span>
      <div>
        <p className="font-display text-[12px] font-bold uppercase tracking-[0.12em]">
          {titulo}
        </p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
          {children}
        </p>
      </div>
    </div>
  );
}
