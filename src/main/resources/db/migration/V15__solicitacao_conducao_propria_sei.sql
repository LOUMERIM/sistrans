-- ============================================================
--  V15 — Solicitante pode declarar que vai dirigir ele mesmo (sem
--  motorista atribuído), informando o documento SEI que autoriza o
--  uso do veículo.
-- ============================================================

ALTER TABLE solicitacao_viagem
    ADD COLUMN conduzido_pelo_solicitante BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN documento_sei VARCHAR(60);

COMMENT ON COLUMN solicitacao_viagem.conduzido_pelo_solicitante
    IS 'Se true, o próprio solicitante dirige — sem motorista atribuído.';
COMMENT ON COLUMN solicitacao_viagem.documento_sei
    IS 'Documento SEI que autoriza o uso do veículo pelo solicitante, obrigatório quando conduzido_pelo_solicitante = true.';
