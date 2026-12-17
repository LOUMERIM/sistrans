-- ============================================================
--  V3 — Gestão de Documentos de Veículo (CRLV, Seguro, IPVA, Tacógrafo, ANTT)
-- ============================================================

CREATE TABLE documento_veiculo (
    id              BIGSERIAL       PRIMARY KEY,
    veiculo_id      BIGINT          NOT NULL
                        REFERENCES veiculo(id) ON DELETE CASCADE,
    tipo_documento  VARCHAR(20)     NOT NULL
                        CHECK (tipo_documento IN ('CRLV', 'SEGURO', 'IPVA', 'TACOGRAFO', 'ANTT', 'OUTRO')),
    numero          VARCHAR(100),
    data_emissao    DATE,
    data_vencimento DATE            NOT NULL,
    observacoes     TEXT,
    created_at      TIMESTAMP       NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP       NOT NULL DEFAULT now()
);

COMMENT ON TABLE documento_veiculo IS 'Documentos do veículo (CRLV, seguro, IPVA, tacógrafo, ANTT) com vencimento para alertas';

CREATE INDEX idx_documento_veiculo_veiculo     ON documento_veiculo(veiculo_id);
CREATE INDEX idx_documento_veiculo_vencimento  ON documento_veiculo(data_vencimento);

-- reaproveita a função que já existe desde a V12 (trg_ocorrencia_updated_at)
CREATE TRIGGER trg_documento_veiculo_updated_at
    BEFORE UPDATE ON documento_veiculo
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();