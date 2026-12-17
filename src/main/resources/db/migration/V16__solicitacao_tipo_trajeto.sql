-- ============================================================
--  V16 — Abrangência da viagem (urbana x intermunicipal). Só viagens
--  intermunicipais exigem antecedência mínima de 3 dias; urbanas podem
--  ser solicitadas para qualquer data.
--
--  Backfill: solicitações já existentes seguiam a regra de antecedência
--  para todas, então recebem INTERMUNICIPAL (comportamento equivalente
--  ao que já tinham). Sem default depois disso — toda solicitação nova
--  precisa escolher explicitamente.
-- ============================================================

ALTER TABLE solicitacao_viagem
    ADD COLUMN tipo_trajeto VARCHAR(20) NOT NULL DEFAULT 'INTERMUNICIPAL';

ALTER TABLE solicitacao_viagem
    ALTER COLUMN tipo_trajeto DROP DEFAULT;

COMMENT ON COLUMN solicitacao_viagem.tipo_trajeto
    IS 'URBANA ou INTERMUNICIPAL — só INTERMUNICIPAL exige antecedência mínima de 3 dias.';
