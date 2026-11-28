# Deploy — RCT Ponto

## Decisões
- Repositório GitHub: `RaulTravagin/rct-ponto` (privado, branch `main`), criado via `gh`.
- Preview do Manus continua em MySQL; produção no Render usa **Postgres**.
- O banco é escolhido pelo prefixo de `DATABASE_URL` (`postgres://` ou `postgresql://` → Postgres).
- Tabelas do Postgres são criadas no boot por `server/ft/migrarPg.ts` (idempotente).

## Arquivos do modo duplo
- `drizzle/schema.pg.ts` — espelho Postgres das tabelas (mesmos nomes de coluna).
- `server/ft/tabelas.ts` — exporta as tabelas do dialeto ativo + `usandoPostgres`.
- `server/ft/migrarPg.ts` — `CREATE TABLE IF NOT EXISTS` + índices.
- `server/db.ts` — escolhe `drizzle-orm/node-postgres` ou `drizzle-orm/mysql2`.
- `server/_core/adminAuth.ts` — upsert em `configuracoes` (`onConflictDoUpdate` no pg).

## Variáveis de ambiente no Render
- `DATABASE_URL` = Internal Database URL do Postgres do Render.
- `ADMIN_PIN` = 3016010405 (senha inicial do painel; vira hash scrypt no primeiro boot).
- `MANUS_JWT_SECRET` = segredo aleatório para assinar a sessão do painel.
- `NODE_ENV` = production.

## Passos
1. [x] Adaptar código para Postgres mantendo MySQL no preview.
2. [ ] Testar o modo Postgres local (porta 3100) antes de publicar.
3. [ ] Conectar Render (API key) e criar Postgres + web service Docker.
4. [ ] Configurar variáveis, validar `/api/health`, `/` e `/rct-gestao-3016`.

## Observações
- `notifyOwner` depende da API do Manus; no Render deve falhar em silêncio (sem quebrar o lançamento).
- `client/index.html` carrega `/api/platform/config.js`; no Render a rota pode 404 (apenas log no console).
