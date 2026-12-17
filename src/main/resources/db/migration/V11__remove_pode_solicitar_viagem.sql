-- ============================================================
--  V11 — "Pode solicitar viagem" deixa de ser um campo configurável por
--  usuário e passa a ser 100% derivado da role (ver RoleUsuario.java):
--  só USUARIO_COMUM não pode solicitar; SUPER_ADMIN/ADMIN/SOLICITANTE podem,
--  sem exceção nem toggle manual. O flag antigo (pode_solicitar_viagem) fazia
--  essa distinção só dentro de SOLICITANTE, o que era redundante.
--
--  Aproveita a migração pra corrigir um gap: USUARIO_COMUM já existe como
--  valor do enum Java (RoleUsuario) e já é oferecido no formulário do admin,
--  mas a CHECK constraint da tabela nunca foi atualizada pra aceitá-lo —
--  criar um usuário com essa role quebraria com erro de banco até aqui.
-- ============================================================

ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_role_check;
ALTER TABLE usuarios ADD CONSTRAINT usuarios_role_check
    CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'SOLICITANTE', 'USUARIO_COMUM'));

ALTER TABLE usuarios DROP COLUMN pode_solicitar_viagem;

COMMENT ON COLUMN usuarios.role IS 'SUPER_ADMIN | ADMIN | SOLICITANTE | USUARIO_COMUM — só USUARIO_COMUM não pode solicitar viagem (RoleUsuario.podeSolicitarViagem()).';
