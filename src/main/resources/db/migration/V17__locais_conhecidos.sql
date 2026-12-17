-- ============================================================
--  V17 — Locais conhecidos: pontos que o Nominatim/OpenStreetMap não acha direito
--  (unidades, postos externos, sede da organização). A busca de endereço consulta
--  esta tabela PRIMEIRO e só depois o mapa público.
--
--  - chave: identificador estável (UN-1, UN-2 …, SEDE, AGENDAMENTO-<id> ...), usado na sincronização.
--  - origem: AGENDAMENTO (veio do sistema de agendamento) ou MANUAL
--    (editado aqui — a sincronização nunca sobrescreve).
--  - precisao: EXATA (ponto do prédio), RUA (ponto da via) ou CIDADE (centro do município).
-- ============================================================
CREATE TABLE IF NOT EXISTS local_conhecido (
    id             BIGSERIAL PRIMARY KEY,
    chave          VARCHAR(60)  NOT NULL UNIQUE,
    nome           VARCHAR(200) NOT NULL,
    apelidos       VARCHAR(600),
    tipo           VARCHAR(10)  NOT NULL,
    municipio      VARCHAR(100),
    endereco       VARCHAR(255),
    latitude       NUMERIC(9,6) NOT NULL,
    longitude      NUMERIC(9,6) NOT NULL,
    precisao       VARCHAR(10),
    origem         VARCHAR(12)  NOT NULL DEFAULT 'MANUAL',
    id_externo     BIGINT,
    ativo          BOOLEAN      NOT NULL DEFAULT TRUE,
    atualizado_em  TIMESTAMP    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_local_conhecido_ativo ON local_conhecido (ativo);

-- Sem cadastro inicial: cada organização cadastra os seus locais pela tela "Locais conhecidos"
-- ou liga a sincronização com o sistema de agendamento (AGENDAMENTO_URL).

