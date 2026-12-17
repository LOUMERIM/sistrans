-- ============================================================
--  V2 — Tabela de Auditoria (audit_log)
--  Registra quem fez o quê e quando em todo o sistema.
-- ============================================================

CREATE TABLE audit_log (
    id              BIGSERIAL       PRIMARY KEY,
    usuario         VARCHAR(100)    NOT NULL,
    role            VARCHAR(20),
    acao            VARCHAR(50)     NOT NULL,
    entidade        VARCHAR(50)     NOT NULL,
    entidade_id     VARCHAR(50),
    detalhes        TEXT,
    ip              VARCHAR(45),
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE audit_log IS 'Log de auditoria — registra todas as ações relevantes do sistema';

CREATE INDEX idx_audit_usuario   ON audit_log(usuario);
CREATE INDEX idx_audit_entidade  ON audit_log(entidade);
CREATE INDEX idx_audit_acao      ON audit_log(acao);
CREATE INDEX idx_audit_created   ON audit_log(created_at DESC);
