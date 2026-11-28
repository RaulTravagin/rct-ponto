import { useState } from "react";
import { Check, MapPin, Pencil, Plus, Trash2, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import {
  botaoCarimbo,
  botaoSecundario,
  campoCompacto,
} from "@/components/ft/estilos";
import { trpc } from "@/lib/trpc";
import { centavosParaInput, formatarMoeda, valorParaCentavos } from "@shared/ft";
import type { Colaborador, Posto } from "@/lib/tipos";

export function AbaCadastros() {
  const utils = trpc.useUtils();
  const postos = trpc.painel.postos.listar.useQuery({ incluirInativos: true });
  const colaboradores = trpc.painel.colaboradores.listar.useQuery({
    incluirInativos: true,
  });

  const atualizarTudo = async () => {
    await Promise.all([
      utils.painel.postos.listar.invalidate(),
      utils.painel.colaboradores.listar.invalidate(),
      utils.publico.opcoes.invalidate(),
    ]);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <SecaoPostos postos={postos.data ?? []} recarregar={atualizarTudo} />
      <SecaoColaboradores
        colaboradores={colaboradores.data ?? []}
        recarregar={atualizarTudo}
      />
    </div>
  );
}

function SecaoPostos({
  postos,
  recarregar,
}: {
  postos: Posto[];
  recarregar: () => Promise<void>;
}) {
  const [novo, setNovo] = useState({ nome: "", endereco: "" });
  const [editando, setEditando] = useState<{ id: number; nome: string; endereco: string } | null>(
    null
  );
  const [confirmando, setConfirmando] = useState<number | null>(null);

  const criar = trpc.painel.postos.criar.useMutation({
    onSuccess: async () => {
      await recarregar();
      setNovo({ nome: "", endereco: "" });
      toast.success("Posto cadastrado.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível cadastrar."),
  });

  const atualizar = trpc.painel.postos.atualizar.useMutation({
    onSuccess: async () => {
      await recarregar();
      setEditando(null);
      toast.success("Posto atualizado.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível atualizar."),
  });

  const excluir = trpc.painel.postos.excluir.useMutation({
    onSuccess: async () => {
      await recarregar();
      setConfirmando(null);
      toast.success("Posto excluído.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível excluir."),
  });

  return (
    <section className="ficha">
      <div className="flex items-center gap-2 border-b-2 border-foreground/15 px-4 py-3">
        <MapPin className="h-4 w-4" />
        <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.14em]">
          Postos de trabalho
        </h2>
        <span className="ml-auto text-[11px] text-muted-foreground">
          {postos.filter(item => item.ativo).length} ativo(s)
        </span>
      </div>

      <form
        className="grid gap-2 border-b-2 border-dashed border-foreground/20 bg-muted/30 p-4 sm:grid-cols-[1.1fr_1fr_auto]"
        onSubmit={evento => {
          evento.preventDefault();
          if (novo.nome.trim().length < 2) {
            toast.error("Informe o nome do posto.");
            return;
          }
          criar.mutate({
            nome: novo.nome.trim(),
            endereco: novo.endereco.trim() || undefined,
          });
        }}
      >
        <input
          className={campoCompacto}
          placeholder="Nome do posto (ex.: Portaria Alphaville)"
          value={novo.nome}
          onChange={evento => setNovo(atual => ({ ...atual, nome: evento.target.value }))}
        />
        <input
          className={campoCompacto}
          placeholder="Endereço (opcional)"
          value={novo.endereco}
          onChange={evento =>
            setNovo(atual => ({ ...atual, endereco: evento.target.value }))
          }
        />
        <button type="submit" className={botaoCarimbo} disabled={criar.isPending}>
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </form>

      <ul className="divide-y divide-border/70">
        {postos.map(posto => (
          <li key={posto.id} className="px-4 py-2.5">
            {editando?.id === posto.id ? (
              <div className="space-y-2">
                <input
                  className={campoCompacto}
                  value={editando.nome}
                  onChange={evento =>
                    setEditando({ ...editando, nome: evento.target.value })
                  }
                />
                <input
                  className={campoCompacto}
                  placeholder="Endereço"
                  value={editando.endereco}
                  onChange={evento =>
                    setEditando({ ...editando, endereco: evento.target.value })
                  }
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={botaoCarimbo}
                    disabled={atualizar.isPending}
                    onClick={() =>
                      atualizar.mutate({
                        id: editando.id,
                        nome: editando.nome,
                        endereco: editando.endereco || null,
                      })
                    }
                  >
                    <Check className="h-3.5 w-3.5" /> Salvar
                  </button>
                  <button
                    type="button"
                    className={botaoSecundario}
                    onClick={() => setEditando(null)}
                  >
                    <X className="h-3.5 w-3.5" /> Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      "truncate text-[13.5px] font-semibold " +
                      (posto.ativo ? "" : "text-muted-foreground line-through")
                    }
                  >
                    {posto.nome}
                  </p>
                  {posto.endereco && (
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {posto.endereco}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className={botaoSecundario + " !px-2 !py-1 !text-[10px]"}
                  onClick={() => atualizar.mutate({ id: posto.id, ativo: !posto.ativo })}
                >
                  {posto.ativo ? "Ativo" : "Inativo"}
                </button>
                <button
                  type="button"
                  title="Editar"
                  className="p-1.5 text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    setEditando({
                      id: posto.id,
                      nome: posto.nome,
                      endereco: posto.endereco ?? "",
                    })
                  }
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {confirmando === posto.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="border-2 border-destructive px-1.5 py-1 text-[10px] font-bold uppercase text-destructive"
                      onClick={() => excluir.mutate({ id: posto.id })}
                    >
                      Excluir
                    </button>
                    <button
                      type="button"
                      className="px-1 text-[10px] uppercase text-muted-foreground"
                      onClick={() => setConfirmando(null)}
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Excluir"
                    className="p-1.5 text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmando(posto.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
        {postos.length === 0 && (
          <li className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
            Nenhum posto cadastrado. Adicione o primeiro acima.
          </li>
        )}
      </ul>
      <p className="border-t-2 border-foreground/15 px-4 py-2.5 text-[11px] text-muted-foreground">
        Postos ativos aparecem no formulário do colaborador. Inativar mantém o
        histórico dos lançamentos.
      </p>
    </section>
  );
}

function SecaoColaboradores({
  colaboradores,
  recarregar,
}: {
  colaboradores: Colaborador[];
  recarregar: () => Promise<void>;
}) {
  const [novo, setNovo] = useState({
    nome: "",
    tipo: "colaborador" as "colaborador" | "freelancer",
    telefone: "",
    valorHora: "",
  });
  const [editando, setEditando] = useState<{
    id: number;
    nome: string;
    tipo: "colaborador" | "freelancer";
    telefone: string;
    valorHora: string;
  } | null>(null);
  const [confirmando, setConfirmando] = useState<number | null>(null);

  const criar = trpc.painel.colaboradores.criar.useMutation({
    onSuccess: async () => {
      await recarregar();
      setNovo({ nome: "", tipo: "colaborador", telefone: "", valorHora: "" });
      toast.success("Colaborador cadastrado.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível cadastrar."),
  });

  const atualizar = trpc.painel.colaboradores.atualizar.useMutation({
    onSuccess: async () => {
      await recarregar();
      setEditando(null);
      toast.success("Cadastro atualizado.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível atualizar."),
  });

  const excluir = trpc.painel.colaboradores.excluir.useMutation({
    onSuccess: async () => {
      await recarregar();
      setConfirmando(null);
      toast.success("Cadastro excluído.");
    },
    onError: falha => toast.error(falha.message || "Não foi possível excluir."),
  });

  return (
    <section className="ficha">
      <div className="flex items-center gap-2 border-b-2 border-foreground/15 px-4 py-3">
        <UserRound className="h-4 w-4" />
        <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.14em]">
          Colaboradores e freelancers
        </h2>
        <span className="ml-auto text-[11px] text-muted-foreground">
          {colaboradores.filter(item => item.ativo).length} ativo(s)
        </span>
      </div>

      <form
        className="grid gap-2 border-b-2 border-dashed border-foreground/20 bg-muted/30 p-4 sm:grid-cols-2"
        onSubmit={evento => {
          evento.preventDefault();
          if (novo.nome.trim().length < 3) {
            toast.error("Informe o nome completo.");
            return;
          }
          criar.mutate({
            nome: novo.nome.trim(),
            tipo: novo.tipo,
            telefone: novo.telefone.trim() || undefined,
            valorHoraCentavos: valorParaCentavos(novo.valorHora),
          });
        }}
      >
        <input
          className={campoCompacto + " sm:col-span-2"}
          placeholder="Nome completo"
          value={novo.nome}
          onChange={evento => setNovo(atual => ({ ...atual, nome: evento.target.value }))}
        />
        <select
          className={campoCompacto}
          value={novo.tipo}
          onChange={evento =>
            setNovo(atual => ({
              ...atual,
              tipo: evento.target.value as "colaborador" | "freelancer",
            }))
          }
        >
          <option value="colaborador">Colaborador</option>
          <option value="freelancer">Freelancer</option>
        </select>
        <input
          className={campoCompacto}
          placeholder="Telefone (opcional)"
          value={novo.telefone}
          onChange={evento =>
            setNovo(atual => ({ ...atual, telefone: evento.target.value }))
          }
        />
        <input
          className={campoCompacto}
          inputMode="decimal"
          placeholder="Valor/hora (R$)"
          value={novo.valorHora}
          onChange={evento =>
            setNovo(atual => ({ ...atual, valorHora: evento.target.value }))
          }
        />
        <button type="submit" className={botaoCarimbo} disabled={criar.isPending}>
          <Plus className="h-3.5 w-3.5" /> Adicionar
        </button>
      </form>

      <ul className="divide-y divide-border/70">
        {colaboradores.map(pessoa => (
          <li key={pessoa.id} className="px-4 py-2.5">
            {editando?.id === pessoa.id ? (
              <div className="space-y-2">
                <input
                  className={campoCompacto}
                  value={editando.nome}
                  onChange={evento =>
                    setEditando({ ...editando, nome: evento.target.value })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className={campoCompacto}
                    value={editando.tipo}
                    onChange={evento =>
                      setEditando({
                        ...editando,
                        tipo: evento.target.value as "colaborador" | "freelancer",
                      })
                    }
                  >
                    <option value="colaborador">Colaborador</option>
                    <option value="freelancer">Freelancer</option>
                  </select>
                  <input
                    className={campoCompacto}
                    placeholder="Telefone"
                    value={editando.telefone}
                    onChange={evento =>
                      setEditando({ ...editando, telefone: evento.target.value })
                    }
                  />
                </div>
                <input
                  className={campoCompacto}
                  inputMode="decimal"
                  placeholder="Valor/hora (R$)"
                  value={editando.valorHora}
                  onChange={evento =>
                    setEditando({ ...editando, valorHora: evento.target.value })
                  }
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={botaoCarimbo}
                    disabled={atualizar.isPending}
                    onClick={() =>
                      atualizar.mutate({
                        id: editando.id,
                        nome: editando.nome,
                        tipo: editando.tipo,
                        telefone: editando.telefone || null,
                        valorHoraCentavos: valorParaCentavos(editando.valorHora),
                      })
                    }
                  >
                    <Check className="h-3.5 w-3.5" /> Salvar
                  </button>
                  <button
                    type="button"
                    className={botaoSecundario}
                    onClick={() => setEditando(null)}
                  >
                    <X className="h-3.5 w-3.5" /> Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      "truncate text-[13.5px] font-semibold " +
                      (pessoa.ativo ? "" : "text-muted-foreground line-through")
                    }
                  >
                    {pessoa.nome}
                  </p>
                  <p className="truncate text-[11.5px] text-muted-foreground">
                    {pessoa.tipo === "freelancer" ? "Freelancer" : "Colaborador"}
                    {" · "}
                    {formatarMoeda(pessoa.valorHoraCentavos)}/h
                    {pessoa.telefone ? ` · ${pessoa.telefone}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className={botaoSecundario + " !px-2 !py-1 !text-[10px]"}
                  onClick={() =>
                    atualizar.mutate({ id: pessoa.id, ativo: !pessoa.ativo })
                  }
                >
                  {pessoa.ativo ? "Ativo" : "Inativo"}
                </button>
                <button
                  type="button"
                  title="Editar"
                  className="p-1.5 text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    setEditando({
                      id: pessoa.id,
                      nome: pessoa.nome,
                      tipo: pessoa.tipo,
                      telefone: pessoa.telefone ?? "",
                      valorHora: centavosParaInput(pessoa.valorHoraCentavos),
                    })
                  }
                >
                  <Pencil className="h-4 w-4" />
                </button>
                {confirmando === pessoa.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="border-2 border-destructive px-1.5 py-1 text-[10px] font-bold uppercase text-destructive"
                      onClick={() => excluir.mutate({ id: pessoa.id })}
                    >
                      Excluir
                    </button>
                    <button
                      type="button"
                      className="px-1 text-[10px] uppercase text-muted-foreground"
                      onClick={() => setConfirmando(null)}
                    >
                      Não
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    title="Excluir"
                    className="p-1.5 text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmando(pessoa.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
        {colaboradores.length === 0 && (
          <li className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
            Nenhum colaborador cadastrado ainda.
          </li>
        )}
      </ul>
      <p className="border-t-2 border-foreground/15 px-4 py-2.5 text-[11px] text-muted-foreground">
        O valor/hora padrão preenche automaticamente o cálculo ao lançar a FT. Você
        ainda pode ajustar caso a caso no painel.
      </p>
    </section>
  );
}
