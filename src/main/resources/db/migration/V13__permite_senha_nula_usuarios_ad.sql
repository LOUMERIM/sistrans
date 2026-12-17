-- ============================================================
--  V13 — Usuários do Active Directory passam a ser auto-cadastrados na
--  tabela "usuarios" no primeiro login (role inicial USUARIO_COMUM, pro dev
--  promover depois — ver AdminAuthService.autenticarViaActiveDirectory), só
--  pra existir na tela de Usuários e ter a role gerenciável.
--
--  Esse registro nunca tem senha local: quem autentica continua sendo o AD,
--  não a tabela local. senha = NULL é o sinal que distingue essas contas
--  "espelho" das contas 100% locais (criadas na mão pelo SUPER_ADMIN, com
--  senha própria) — daí a coluna deixar de ser NOT NULL.
-- ============================================================

ALTER TABLE usuarios ALTER COLUMN senha DROP NOT NULL;

COMMENT ON COLUMN usuarios.senha IS 'Hash BCrypt da senha local. NULL = conta "espelho" do Active Directory (auto-cadastrada no 1º login) — quem autentica é o AD, não esta coluna.';
