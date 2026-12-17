-- ============================================================
--  V4 — Chat da viagem (admin <-> motorista)
--  Cada conversa é vinculada a uma tarefa_transporte (viagem).
--  O admin conversa com o motorista de viagens AGENDADA / EM_ANDAMENTO.
-- ============================================================

CREATE TABLE mensagem_chat (
    id              BIGSERIAL   PRIMARY KEY,
    tarefa_id       BIGINT      NOT NULL
                        REFERENCES tarefa_transporte(id) ON DELETE CASCADE,
    remetente_tipo  VARCHAR(20) NOT NULL
                        CHECK (remetente_tipo IN ('ADMIN', 'MOTORISTA')),
    remetente_nome  VARCHAR(150) NOT NULL,
    conteudo        TEXT        NOT NULL,
    lida            BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP   NOT NULL DEFAULT now()
);

COMMENT ON TABLE mensagem_chat IS 'Mensagens trocadas entre o setor de transporte (admin) e o motorista de uma viagem';
COMMENT ON COLUMN mensagem_chat.remetente_tipo IS 'Quem enviou: ADMIN ou MOTORISTA';
COMMENT ON COLUMN mensagem_chat.lida IS 'Marcada como TRUE quando o outro lado abre a conversa';

CREATE INDEX idx_mensagem_chat_tarefa      ON mensagem_chat(tarefa_id, created_at);
CREATE INDEX idx_mensagem_chat_nao_lidas   ON mensagem_chat(tarefa_id, remetente_tipo) WHERE lida = FALSE;
-- ============================================================
--  Adicionar colunas de redação (LGPD) em mensagem_chat
--  Tarjamento: quando dado sensível é detectado, o conteúdo é substituído.
-- ============================================================

ALTER TABLE mensagem_chat
ADD COLUMN redigida BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN redigida_por VARCHAR(100),
ADD COLUMN redigida_em TIMESTAMP;

COMMENT ON COLUMN mensagem_chat.redigida IS 'Indica se a mensagem foi editada/tarjada por questões de LGPD (dados sensíveis removidos)';
COMMENT ON COLUMN mensagem_chat.redigida_por IS 'Usuário que realizou a tarjação';
COMMENT ON COLUMN mensagem_chat.redigida_em IS 'Data/hora da tarjação';