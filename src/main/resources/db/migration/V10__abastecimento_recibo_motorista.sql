-- ============================================================
--  V10 — Abastecimento pelo motorista: recibo (foto), geolocalização
--  e vínculo com o motorista que registrou.
--
--  O motorista passa a poder registrar o próprio abastecimento (litros +
--  preço/litro) com foto do recibo. A imagem do recibo é retida por um
--  período configurável (padrão 90 dias, ver AbastecimentoRetencaoService)
--  e depois zerada — o registro do abastecimento em si (litros, valores,
--  data, local) permanece para sempre no histórico.
-- ============================================================

ALTER TABLE gasto_consumo
    ADD COLUMN motorista_id        BIGINT        REFERENCES motoristas(id) ON DELETE SET NULL,
    ADD COLUMN recibo_imagem       BYTEA,
    ADD COLUMN recibo_content_type VARCHAR(100),
    ADD COLUMN recibo_expira_em    DATE,
    ADD COLUMN latitude            NUMERIC(9,6),
    ADD COLUMN longitude           NUMERIC(9,6);

COMMENT ON COLUMN gasto_consumo.motorista_id IS 'Motorista que registrou o abastecimento pelo app (NULL em lançamentos manuais do admin).';
COMMENT ON COLUMN gasto_consumo.recibo_imagem IS 'Foto do recibo (bytea); zerada automaticamente após recibo_expira_em — o registro do abastecimento permanece.';
COMMENT ON COLUMN gasto_consumo.recibo_expira_em IS 'Data-limite de retenção da imagem do recibo (envio + N dias, ver app.abastecimento.recibo-retencao-dias). NULL quando não há recibo.';

CREATE INDEX idx_consumo_motorista     ON gasto_consumo(motorista_id);
CREATE INDEX idx_consumo_recibo_expira ON gasto_consumo(recibo_expira_em);
