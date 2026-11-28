# TODO — FT & Freelancer

## 1. Lançamento pelo colaborador (formulário público)
- [x] Formulário aberto, sem login, acessível pelo celular, com: nome do colaborador, tipo (FT ou freelancer), posto, data, horário de chegada, horário de saída e observação opcional.
- [x] Cálculo automático das horas trabalhadas a partir dos horários informados, exibido em tempo real antes do envio (inclui virada de meia-noite e intervalo opcional).
- [x] Envio grava o lançamento no banco com status inicial "pendente" e mostra confirmação com resumo (horas, valor/hora e valor total calculados).
- [x] Falha de notificação ao responsável não impede a gravação do lançamento.

## 2. Aviso de novo lançamento
- [x] Ao registrar FT ou diária, o responsável recebe uma notificação com colaborador, tipo, posto, data, horários e horas.
- [x] Erros da notificação são registrados em log e não quebram o fluxo do colaborador.

## 3. Acesso ao painel
- [x] Painel administrativo em rota própria protegida por senha (PIN), com sessão persistente em cookie httpOnly e opção de sair.
- [x] Tentativas de acesso sem sessão válida às rotas administrativas retornam erro de autorização, nunca dados.
- [x] Troca de senha dentro do painel, exigindo a senha atual.

## 4. Tabela geral de lançamentos
- [x] Lista todos os lançamentos com colaborador, tipo, posto, data, horários, horas, valor/hora, valor total e status de pagamento.
- [x] Filtros por período (data inicial/final, atalhos de mês atual/anterior), posto, colaborador, tipo e status de pagamento, além de busca por nome.
- [x] Totais de horas e valores acompanham o conjunto filtrado (total, pendente e pago).

## 5. Edição de lançamentos
- [x] Editar qualquer lançamento: data, posto, horários de chegada e saída, intervalo, valor/hora e valor total.
- [x] Ao alterar horários, horas e valor total são recalculados; o valor total pode ser sobrescrito manualmente.
- [x] Exclusão de lançamento com confirmação.

## 6. Controle de pagamento
- [x] Marcar lançamento como pendente ou pago individualmente, com data de pagamento registrada.
- [x] Marcar vários lançamentos como pagos de uma só vez, a partir da seleção na tabela.
- [x] Indicação visual clara do que está em aberto (pendente) e do que já foi pago.

## 7. Resumo por colaborador, posto e período
- [x] Totais de horas e valores agrupados por colaborador, por posto e por período (dia), respeitando os filtros ativos.
- [x] Destaque de valores pendentes por colaborador.

## 8. Cadastros de apoio
- [x] Cadastro de postos (nome, endereço, ativo) com criação, edição e ativação/desativação.
- [x] Cadastro de colaboradores e freelancers (nome, tipo, telefone, valor/hora padrão) com criação, edição e ativação/desativação.
- [x] Postos e colaboradores ativos alimentam o formulário público e preenchem automaticamente o valor/hora no painel.

## 9. Exportação CSV
- [x] Exportar em CSV os lançamentos filtrados, com cabeçalho em português, valores em formato brasileiro e separador compatível com Excel.

## 10. Entrega
- [x] Layout industrial (ficha de ponto): tipografia Archivo, azul-marinho e amarelo-carimbo, responsivo.
- [x] Rotas declaradas em `/manus-routes.json`, `app.config.ts` com logo e metadados.
- [ ] Verificação de tipos sem erros e checkpoint publicado.
