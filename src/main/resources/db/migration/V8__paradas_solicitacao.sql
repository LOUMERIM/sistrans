-- ============================================================
--  V8 — Paradas intermediárias em Solicitação de Viagem
--
--  Permite que o solicitante cadastre paradas entre origem e destino.
--  A ordem das paradas no trajeto é preservada pela coluna `ordem`
--  (1 = primeira parada após a origem, 2 = segunda, etc.).
--
--  O limite de paradas por solicitação é controlado na camada de serviço
--  (SolicitacaoViagemService.LIMITE_PARADAS = 20) e não é exposto
--  explicitamente na UI.
-- ============================================================

CREATE TABLE parada_solicitacao (
    id              BIGSERIAL       PRIMARY KEY,
    solicitacao_id  BIGINT          NOT NULL
                        REFERENCES solicitacao_viagem(id) ON DELETE CASCADE,
    ordem           INTEGER         NOT NULL,
    descricao       VARCHAR(255)    NOT NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  parada_solicitacao        IS 'Paradas intermediárias entre origem e destino de uma solicitação de viagem';
COMMENT ON COLUMN parada_solicitacao.ordem   IS 'Ordem da parada no trajeto (1 = primeira parada após a origem)';
COMMENT ON COLUMN parada_solicitacao.descricao IS 'Endereço ou descrição da parada';

-- Índice composto para buscar paradas ordenadas de uma solicitação
CREATE INDEX idx_parada_solicitacao ON parada_solicitacao(solicitacao_id, ordem);

-- Trigger de updated_at (mesma função compartilhada das demais tabelas)
CREATE TRIGGER trg_parada_solicitacao_updated_at
    BEFORE UPDATE ON parada_solicitacao
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
