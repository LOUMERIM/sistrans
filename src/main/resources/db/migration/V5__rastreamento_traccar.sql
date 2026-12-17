-- ============================================================
--  V5 — Rastreamento de viagens via Traccar (device por motorista)
-- ============================================================

-- Identificador único do rastreador (device no Traccar) de cada motorista.
-- Preenchido quando o app do motorista é configurado. O app envia as posições
-- ao Traccar usando este uniqueId.
ALTER TABLE motoristas
    ADD COLUMN rastreador_unique_id VARCHAR(64);

ALTER TABLE motoristas
    ADD CONSTRAINT uk_motoristas_rastreador UNIQUE (rastreador_unique_id);

COMMENT ON COLUMN motoristas.rastreador_unique_id
    IS 'uniqueId do device no Traccar (app do motorista). NULL enquanto não configurado.';

-- Vínculo opcional de um ponto de rastreamento com a viagem (tarefa).
-- Preenchido no snapshot da rota gravado ao concluir a viagem.
ALTER TABLE rastreamento
    ADD COLUMN tarefa_id BIGINT;

ALTER TABLE rastreamento
    ADD CONSTRAINT fk_rastreamento_tarefa
        FOREIGN KEY (tarefa_id) REFERENCES tarefa_transporte(id) ON DELETE SET NULL;

CREATE INDEX idx_rastreamento_tarefa ON rastreamento(tarefa_id);
