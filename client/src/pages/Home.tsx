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
import { botaoPrimario, campoBase } from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import {
  ROTULOS_TIPO,
  ROTULOS_VINCULO,
  calcularMinutos,
  dataParaInput,
  formatarHoras,
} from "@shared/ft";

type Resultado = {
  id: number;
  minutosTrabalhados: number;
};

const normalizar = (valor: string) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const rotuloCampo = "mb-1.5 block text-[13px] font-medium text-foreground";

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
      setErro("Informe a data do plantão.");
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

  const dataBR = data.split("-").reverse().join("/");

  return (
    <div className="flex min-h-screen flex-col">
      <Cabecalho />

      <main className="container flex-1 py-8 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
          <section>
            <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-[12px] font-medium text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
              Registro de plantão
            </span>

            <h1 className="mt-4 text-[30px] font-bold leading-[1.12] tracking-tight sm:text-[38px]">
              Registre seu plantão
              <br className="hidden sm:block" /> em menos de um minuto
            </h1>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              Informe o posto, o dia e os horários. O total de horas aparece na hora e o
              gestor confere os valores antes do pagamento.
            </p>

            {resultado ? (
              <div className="ficha mt-7 p-5 sm:p-7">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <CheckCircle2 className="h-5 w-5 text-secondary-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[18px] font-semibold tracking-tight">
                      Lançamento registrado
                    </h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      Protocolo nº {resultado.id}
                    </p>
                  </div>
                  <span className="selo selo--pendente">Pendente</span>
                </div>

                <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Linha rotulo="Nome" valor={nome} />
                  <Linha rotulo="Vínculo" valor={ROTULOS_TIPO[tipo]} />
                  <Linha rotulo="Posto" valor={nomePosto} />
                  <Linha rotulo="Data" valor={dataBR} />
                  <Linha rotulo="Chegada" valor={entrada} />
                  <Linha rotulo="Saída" valor={saida} />
                </dl>

                <div className="mt-6 flex items-end justify-between gap-4 rounded-xl bg-muted/70 px-4 py-3">
                  <div>
                    <p className="text-[12px] font-medium text-muted-foreground">
                      Horas trabalhadas
                    </p>
                    <p className="numero-ponto mt-0.5 text-[30px] font-bold leading-none tracking-tight">
                      {formatarHoras(resultado.minutosTrabalhados)}
                    </p>
                  </div>
                  <p className="max-w-[210px] text-right text-[11.5px] leading-relaxed text-muted-foreground">
                    O valor é calculado pelo gestor conforme o seu cadastro.
                  </p>
                </div>

                <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
                  O gestor recebeu o aviso e vai conferir o lançamento. O pagamento
                  aparece como <strong className="font-semibold text-foreground">pendente</strong>{" "}
                  até ser marcado como pago.
                </p>

                <button type="button" onClick={limpar} className={botaoPrimario + " mt-5 w-full sm:w-auto"}>
                  Registrar outro plantão
                </button>
              </div>
            ) : (
              <form onSubmit={enviar} className="ficha mt-7 p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold tracking-tight">
                    Dados do plantão
                  </h2>
                  <span className="rounded-md bg-muted px-2 py-1 text-[12px] font-medium text-muted-foreground">
                    {dataBR}
                  </span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="nome" className={rotuloCampo}>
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
                      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#2f6b4f]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cadastro encontrado ({ROTULOS_VINCULO[colaborador.tipo]})
                      </p>
                    )}
                  </div>

                  <div>
                    <span className={rotuloCampo}>Vínculo</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTipo("ft")}
                        className={
                          "rounded-xl border px-3 py-2.5 text-left transition-colors " +
                          (tipo === "ft"
                            ? "border-foreground bg-foreground text-primary-foreground"
                            : "border-border bg-card hover:bg-muted")
                        }
                      >
                        <span className="block text-[13.5px] font-semibold">Plantão extra</span>
                        <span
                          className={
                            "mt-0.5 block text-[11.5px] " +
                            (tipo === "ft" ? "text-primary-foreground/70" : "text-muted-foreground")
                          }
                        >
                          Colaborador da escala
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTipo("freelancer")}
                        className={
                          "rounded-xl border px-3 py-2.5 text-left transition-colors " +
                          (tipo === "freelancer"
                            ? "border-foreground bg-foreground text-primary-foreground"
                            : "border-border bg-card hover:bg-muted")
                        }
                      >
                        <span className="block text-[13.5px] font-semibold">Prestador de serviço</span>
                        <span
                          className={
                            "mt-0.5 block text-[11.5px] " +
                            (tipo === "freelancer"
                              ? "text-primary-foreground/70"
                              : "text-muted-foreground")
                          }
                        >
                          Diária por serviço
                        </span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="posto" className={rotuloCampo}>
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
                      <label htmlFor="data" className={rotuloCampo}>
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
                      <label htmlFor="intervalo" className={rotuloCampo}>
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
                      <label htmlFor="entrada" className={rotuloCampo}>
                        Chegada
                      </label>
                      <input
                        id="entrada"
                        type="time"
                        className={campoBase + " numero-ponto text-base"}
                        value={entrada}
                        onChange={evento => setEntrada(evento.target.value)}
                      />
                    </div>
                    <ArrowRight className="mb-3 h-4 w-4 text-muted-foreground" />
                    <div>
                      <label htmlFor="saida" className={rotuloCampo}>
                        Saída
                      </label>
                      <input
                        id="saida"
                        type="time"
                        className={campoBase + " numero-ponto text-base"}
                        value={saida}
                        onChange={evento => setSaida(evento.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 lg:hidden">
                    <span className="text-[12.5px] text-muted-foreground">
                      Horas trabalhadas
                    </span>
                    <span className="numero-ponto text-[15px] font-semibold">
                      {minutos > 0 ? formatarHoras(minutos) : "0h00"}
                    </span>
                  </div>

                  <div>
                    <label htmlFor="observacao" className={rotuloCampo}>
                      Observação <span className="font-normal text-muted-foreground">(opcional)</span>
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
                    <div className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-[13px] font-medium text-destructive">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{erro}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={criar.isPending}
                    className={botaoPrimario + " h-12 w-full text-[15px]"}
                  >
                    {criar.isPending ? "Registrando…" : "Registrar plantão"}
                    {!criar.isPending && <ArrowRight className="h-4 w-4" />}
                  </button>
                  <p className="text-center text-[11.5px] leading-relaxed text-muted-foreground">
                    Confira os horários antes de enviar. Depois do envio, só o gestor
                    pode corrigir os valores. Registro interno e informativo.
                  </p>
                </div>
              </form>
            )}
          </section>

          <aside className="lg:pt-1">
            <div className="ficha sticky top-[76px] hidden overflow-hidden lg:block">
              <div className="border-b border-border px-5 py-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Resumo do plantão
                </p>
                <p className="numero-ponto mt-1 text-[15px] font-semibold">{dataBR}</p>
              </div>

              <div className="space-y-3.5 p-5">
                <ResumoLinha
                  icone={<User className="h-4 w-4" />}
                  rotulo="Nome"
                  valor={nome.trim() || "—"}
                />
                <ResumoLinha
                  icone={<MapPin className="h-4 w-4" />}
                  rotulo="Posto"
                  valor={nomePosto || "—"}
                />
                <ResumoLinha
                  icone={<Clock3 className="h-4 w-4" />}
                  rotulo="Jornada"
                  valor={`${entrada || "--:--"} → ${saida || "--:--"}`}
                />
              </div>

              <div className="border-t border-border bg-muted/60 px-5 py-4">
                <p className="text-[12px] font-medium text-muted-foreground">
                  Horas trabalhadas
                </p>
                <p className="numero-ponto mt-1 text-[38px] font-bold leading-none tracking-tight">
                  <span className={minutos > 0 ? "" : "text-muted-foreground/30"}>
                    {minutos > 0 ? formatarHoras(minutos) : "0h00"}
                  </span>
                </p>
                {Number(intervalo) > 0 && (
                  <p className="mt-1 text-[11.5px] text-muted-foreground">
                    descontando {intervalo} min de intervalo
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <Passo numero="1" titulo="Preencha os dados">
                Nome, posto, data e horários. Se você já tem cadastro, o valor da hora
                entra automaticamente.
              </Passo>
              <Passo numero="2" titulo="Confira as horas">
                O total aparece no resumo ao lado, já descontando o intervalo.
              </Passo>
              <Passo numero="3" titulo="Aguarde a conferência">
                O gestor recebe o aviso na hora e libera o pagamento.
              </Passo>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="container flex flex-col gap-1 py-5 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5" />
            RCT Ponto — registro interno de plantões e serviços
          </p>
          <p className="text-[11.5px] text-muted-foreground">
            Uso interno e informativo. Não substitui o registro oficial de ponto.
          </p>
        </div>
      </footer>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-[12px] font-medium text-muted-foreground">{rotulo}</dt>
      <dd className="mt-0.5 truncate text-[14.5px] font-medium">{valor || "—"}</dd>
    </div>
  );
}

function ResumoLinha({
  icone,
  rotulo,
  valor,
}: {
  icone: React.ReactNode;
  rotulo: string;
  valor: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-muted-foreground">{icone}</span>
      <div className="min-w-0">
        <p className="text-[11.5px] text-muted-foreground">{rotulo}</p>
        <p className="truncate text-[14px] font-medium">{valor}</p>
      </div>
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
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[12px] font-semibold text-secondary-foreground">
        {numero}
      </span>
      <div>
        <p className="text-[13.5px] font-semibold">{titulo}</p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
          {children}
        </p>
      </div>
    </div>
  );
}
