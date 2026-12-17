-- ============================================================
--  V14 — Documento de cadastro deixa de existir; e-mail vira a identidade
--  interna do motorista (completa a migração iniciada na V7, que já
--  tinha trocado o LOGIN para e-mail, mas mantinha o documento de cadastro
--  como subject do JWT e chave de referência no resto do sistema).
--
--  Backfill: motoristas sem e-mail cadastrado recebem um e-mail
--  provisório (baseado no id) para permitir a coluna NOT NULL — o admin
--  deve corrigi-lo depois, já que login por e-mail deixa de funcionar
--  pra quem ficar com o provisório.
-- ============================================================

UPDATE motoristas
   SET email = 'motorista' || id || '@pendente.local'
 WHERE email IS NULL;

ALTER TABLE motoristas
    ALTER COLUMN email SET NOT NULL;

DROP INDEX IF EXISTS uk_motoristas_email_lower;
CREATE UNIQUE INDEX uk_motoristas_email_lower ON motoristas (lower(email));
COMMENT ON INDEX uk_motoristas_email_lower
    IS 'E-mail do motorista único (case-insensitive) — login e identidade interna.';

-- vw_motoristas_cnh_alerta (view de apoio, não usada pelo backend) referenciava
-- documento_cadastro — recriada com email antes de dropar a coluna (DROP+CREATE, não
-- CREATE OR REPLACE, porque o Postgres não deixa renomear coluna de view assim).
DROP VIEW IF EXISTS vw_motoristas_cnh_alerta;
CREATE VIEW vw_motoristas_cnh_alerta AS
SELECT id,
       nome,
       email,
       cnh,
       categoria_cnh,
       validade_cnh,
       status,
       CASE
           WHEN validade_cnh < CURRENT_DATE THEN 'VENCIDA'
           WHEN validade_cnh < (CURRENT_DATE + INTERVAL '30 days') THEN 'VENCE_EM_30_DIAS'
           ELSE 'OK'
       END AS situacao_cnh
FROM motoristas
ORDER BY validade_cnh;

ALTER TABLE motoristas
    DROP COLUMN documento_cadastro;

