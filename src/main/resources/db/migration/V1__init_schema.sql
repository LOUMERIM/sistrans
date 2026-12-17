-- ============================================================
--  SISTEMA DE GERENCIAMENTO DE TRANSPORTE
--  Banco: transporte_db  |  PostgreSQL 15+
-- ============================================================
--  FUNÇÃO COMPARTILHADA: atualiza updated_at automaticamente
-- ============================================================
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================
--  TABELA: veiculo
--  Glossário:
--    tipo_uso        CARGA (capacidade em kg) | PASSAGEIRO (nº assentos) | MISTO (ambos)
--    status          DISPONIVEL | EM_ROTA | MANUTENCAO
-- ============================================================
CREATE TABLE veiculo (
    id                  BIGSERIAL       PRIMARY KEY,
    placa               VARCHAR(10)     NOT NULL UNIQUE,
    modelo              VARCHAR(100)    NOT NULL,
    marca               VARCHAR(100)    NOT NULL,
    ano_fabricacao      INTEGER,
    tipo_uso            VARCHAR(20)     NOT NULL
                            CHECK (tipo_uso IN ('CARGA', 'PASSAGEIRO', 'MISTO')),
    capacidade          DECIMAL(10, 2)  NOT NULL,
    status              VARCHAR(20)     NOT NULL DEFAULT 'DISPONIVEL'
                            CHECK (status IN ('DISPONIVEL', 'EM_ROTA', 'MANUTENCAO')),
    quilometragem_atual DECIMAL(12, 2)  NOT NULL DEFAULT 0.00,
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  veiculo                     IS 'Cadastro de veículos';
COMMENT ON COLUMN veiculo.placa               IS 'Placa do veículo';
COMMENT ON COLUMN veiculo.tipo_uso            IS 'CARGA = capacidade em kg | PASSAGEIRO = número de assentos | MISTO = carga e passageiros';
COMMENT ON COLUMN veiculo.status              IS 'DISPONIVEL, EM_ROTA ou MANUTENCAO';
COMMENT ON COLUMN veiculo.quilometragem_atual IS 'Odômetro - atualizado ao concluir cada tarefa';

CREATE TRIGGER trg_veiculo_updated_at
    BEFORE UPDATE ON veiculo
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_veiculo_status ON veiculo(status);


-- ============================================================
--  TABELA: motoristas
--  Motoristas (efetivos ou temporários — nome da tabela é
--  histórico; veja observação sobre isso na mensagem anexa).
--  Login do motorista: documento de cadastro + senha (BCrypt).
-- ============================================================
CREATE TABLE motoristas (
    id                   BIGSERIAL       PRIMARY KEY,
    nome                 VARCHAR(150)    NOT NULL,
    documento_cadastro       VARCHAR(20)     NOT NULL UNIQUE,
    cnh                  VARCHAR(20)     NOT NULL UNIQUE,
    categoria_cnh        VARCHAR(5)      NOT NULL
                             CHECK (categoria_cnh IN ('A','B','C','D','E','AB','AC','AD','AE')),
    validade_cnh         DATE            NOT NULL,
    telefone             VARCHAR(20),
    email                VARCHAR(150),
    status               VARCHAR(20)     NOT NULL DEFAULT 'DISPONIVEL'
                             CHECK (status IN ('DISPONIVEL','EM_ROTA','INATIVO')),
    tipo_contrato        VARCHAR(20)     NOT NULL
                             CHECK (tipo_contrato IN ('EFETIVO', 'TEMPORARIO')),
    data_inicio_contrato DATE            NOT NULL,
    data_fim_contrato    DATE,           -- NULL = contrato por tempo indeterminado (padrão p/ EFETIVO)
    veiculo_id           BIGINT
                             REFERENCES veiculo(id) ON DELETE SET NULL,
    senha                VARCHAR(100),   -- hash BCrypt; NULL = login ainda não liberado pelo admin
    observacoes          TEXT,
    created_at           TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  motoristas                    IS 'Motoristas (efetivos ou temporários)';
COMMENT ON COLUMN motoristas.documento_cadastro     IS 'Documento de cadastro do motorista (só dígitos, sem espaços) — usado como login';
COMMENT ON COLUMN motoristas.categoria_cnh      IS 'Categoria da CNH: B, C, D, E, AB, AD, AE...';
COMMENT ON COLUMN motoristas.validade_cnh       IS 'Data de validade da CNH — motorista com CNH vencida não pode ser atribuído a tarefas';
COMMENT ON COLUMN motoristas.tipo_contrato      IS 'EFETIVO = vínculo permanente | TEMPORARIO = vínculo por temporada';
COMMENT ON COLUMN motoristas.data_fim_contrato  IS 'NULL = contrato por tempo indeterminado';
COMMENT ON COLUMN motoristas.veiculo_id         IS 'Veículo atualmente atrelado a este motorista (opcional)';
COMMENT ON COLUMN motoristas.senha              IS 'Hash BCrypt da senha de acesso do motorista (CPF/título + senha). NULL = login ainda não liberado.';

CREATE TRIGGER trg_motorista_updated_at
    BEFORE UPDATE ON motoristas
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_motorista_status        ON motoristas(status);
CREATE INDEX idx_motorista_contrato      ON motoristas(data_fim_contrato);
CREATE INDEX idx_motorista_tipo_contrato ON motoristas(tipo_contrato);
CREATE INDEX idx_motorista_veiculo       ON motoristas(veiculo_id);
CREATE INDEX idx_motorista_validade_cnh  ON motoristas(validade_cnh);


-- ============================================================
--  TABELA: tarefa_transporte
--  Gerencia viagens, rotas e entregas (tasks).
--  veiculo_id é opcional: a tarefa pode nascer sem veículo e o
--  motorista vincula o seu ao assumir a tarefa.
-- ============================================================
CREATE TABLE tarefa_transporte (
    id                  BIGSERIAL       PRIMARY KEY,
    veiculo_id          BIGINT
                            REFERENCES veiculo(id) ON DELETE RESTRICT,
    motorista_id        BIGINT
                            REFERENCES motoristas(id) ON DELETE SET NULL,
    descricao_origem    VARCHAR(255)    NOT NULL,
    descricao_destino   VARCHAR(255)    NOT NULL,
    tipo_uso            VARCHAR(20)     NOT NULL
                            CHECK (tipo_uso IN ('CARGA', 'PASSAGEIRO', 'MISTO')),
    km_esperada         DECIMAL(10, 2),
    km_rodada           DECIMAL(10, 2),
    km_inicio_odometro  DECIMAL(12, 2),
    km_final_odometro   DECIMAL(12, 2),
    status_tarefa       VARCHAR(20)     NOT NULL DEFAULT 'AGENDADA'
                            CHECK (status_tarefa IN ('AGENDADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA')),
    data_agendada       DATE,
    observacoes         TEXT,
    data_inicio         TIMESTAMP,
    data_fim            TIMESTAMP,
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  tarefa_transporte                IS 'Tarefas / viagens atribuídas aos veículos';
COMMENT ON COLUMN tarefa_transporte.tipo_uso       IS 'Tipo de uso exigido pela tarefa (mesmo domínio de veiculo.tipo_uso, sem duplicar enum) — o motorista só vê tarefas compatíveis com seu veículo';
COMMENT ON COLUMN tarefa_transporte.km_esperada    IS 'KM calculada antes da viagem (planejado)';
COMMENT ON COLUMN tarefa_transporte.km_rodada      IS 'KM real apontada ao concluir a tarefa';
COMMENT ON COLUMN tarefa_transporte.km_inicio_odometro IS 'Odômetro do veículo no início da tarefa';
COMMENT ON COLUMN tarefa_transporte.km_final_odometro  IS 'Odômetro do veículo ao concluir — permite calcular km_rodada automaticamente';
COMMENT ON COLUMN tarefa_transporte.status_tarefa  IS 'AGENDADA → EM_ANDAMENTO → CONCLUIDA | CANCELADA';
COMMENT ON COLUMN tarefa_transporte.data_agendada  IS 'Data pretendida para a tarefa. Hoje ou NULL = nasce EM_ANDAMENTO (imediata); futura = nasce AGENDADA';

CREATE TRIGGER trg_tarefa_updated_at
    BEFORE UPDATE ON tarefa_transporte
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_tarefa_veiculo       ON tarefa_transporte(veiculo_id);
CREATE INDEX idx_tarefa_motorista     ON tarefa_transporte(motorista_id);
CREATE INDEX idx_tarefa_status        ON tarefa_transporte(status_tarefa);
CREATE INDEX idx_tarefa_data_inicio   ON tarefa_transporte(data_inicio);
CREATE INDEX idx_tarefa_data_agendada ON tarefa_transporte(data_agendada);
CREATE INDEX idx_tarefa_tipo_uso      ON tarefa_transporte(tipo_uso);


-- ============================================================
--  TABELA: gasto_consumo
--  Registra abastecimentos e consumo de combustível/energia.
-- ============================================================
CREATE TABLE gasto_consumo (
    id                  BIGSERIAL       PRIMARY KEY,
    veiculo_id          BIGINT          NOT NULL
                            REFERENCES veiculo(id) ON DELETE RESTRICT,
    tarefa_id           BIGINT
                            REFERENCES tarefa_transporte(id) ON DELETE SET NULL,
    data_abastecimento  TIMESTAMP       NOT NULL DEFAULT NOW(),
    tipo_combustivel    VARCHAR(50)     NOT NULL,
    litros_kwh          DECIMAL(10, 3)  NOT NULL,
    valor_unitario      DECIMAL(10, 4),
    valor_total         DECIMAL(12, 2)  NOT NULL,
    posto_local         VARCHAR(255),
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  gasto_consumo                  IS 'Histórico de abastecimentos e consumo energético';
COMMENT ON COLUMN gasto_consumo.tarefa_id        IS 'Vincula o gasto a uma tarefa/rota específica (opcional)';
COMMENT ON COLUMN gasto_consumo.litros_kwh       IS 'Litros (combustível) ou kWh (elétrico)';
COMMENT ON COLUMN gasto_consumo.tipo_combustivel IS 'Gasolina, Diesel, Elétrico, Etanol';

CREATE INDEX idx_consumo_veiculo ON gasto_consumo(veiculo_id);
CREATE INDEX idx_consumo_tarefa  ON gasto_consumo(tarefa_id);
CREATE INDEX idx_consumo_data    ON gasto_consumo(data_abastecimento);


-- ============================================================
--  TABELA: gasto_manutencao
--  Controla o histórico e custos de manutenção veicular.
-- ============================================================
CREATE TABLE gasto_manutencao (
    id                  BIGSERIAL       PRIMARY KEY,
    veiculo_id          BIGINT          NOT NULL
                            REFERENCES veiculo(id) ON DELETE RESTRICT,
    data_manutencao     DATE            NOT NULL DEFAULT CURRENT_DATE,
    tipo_manutencao     VARCHAR(20)     NOT NULL
                            CHECK (tipo_manutencao IN ('PREVENTIVA', 'CORRETIVA')),
    descricao           TEXT            NOT NULL,
    valor_total         DECIMAL(12, 2)  NOT NULL,
    oficina             VARCHAR(255),
    km_na_manutencao    DECIMAL(12, 2),
    created_at          TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  gasto_manutencao                 IS 'Histórico de manutenções preventivas e corretivas';
COMMENT ON COLUMN gasto_manutencao.tipo_manutencao IS 'PREVENTIVA (revisão programada) ou CORRETIVA (reparo)';
COMMENT ON COLUMN gasto_manutencao.km_na_manutencao IS 'Quilometragem do veículo no momento da manutenção';

CREATE INDEX idx_manutencao_veiculo ON gasto_manutencao(veiculo_id);
CREATE INDEX idx_manutencao_data    ON gasto_manutencao(data_manutencao);


-- ============================================================
--  TABELA: rastreamento
--  Pings de GPS dos veículos em tempo real / histórico.
--  ⚠ Tabela de alto volume ⚠ - índices essenciais aqui.
-- ============================================================
CREATE TABLE rastreamento (
    id          BIGSERIAL       PRIMARY KEY,
    veiculo_id  BIGINT          NOT NULL
                    REFERENCES veiculo(id) ON DELETE CASCADE,
    latitude    DECIMAL(10, 7)  NOT NULL,
    longitude   DECIMAL(10, 7)  NOT NULL,
    velocidade  DECIMAL(6, 2),
    data_hora   TIMESTAMP       NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  rastreamento            IS 'Histórico de posições GPS dos veículos';
COMMENT ON COLUMN rastreamento.velocidade IS 'Velocidade em km/h no momento do ping (opcional)';

-- Índice composto: busca a posição mais recente de um veículo com eficiência
CREATE INDEX idx_rastreamento_veiculo_data ON rastreamento(veiculo_id, data_hora DESC);


-- ============================================================
--  TABELA: usuarios
--  Contas locais (fora do Active Directory): SUPER_ADMIN,
--  ADMIN e SOLICITANTE. Motoristas logam por motoristas,
--  não por aqui.
-- ============================================================
CREATE TABLE usuarios (
    id                      BIGSERIAL PRIMARY KEY,
    login                   VARCHAR(60)  NOT NULL UNIQUE,
    senha                   VARCHAR(100) NOT NULL,
    nome                    VARCHAR(150) NOT NULL,
    role                    VARCHAR(20)  NOT NULL
                                CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'SOLICITANTE')),
    ativo                   BOOLEAN      NOT NULL DEFAULT TRUE,
    pode_solicitar_viagem   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at              TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at              TIMESTAMP    NOT NULL DEFAULT now()
);

COMMENT ON TABLE  usuarios                       IS 'Contas administrativas locais (fora do Active Directory)';
COMMENT ON COLUMN usuarios.role                  IS 'SUPER_ADMIN | ADMIN | SOLICITANTE';
COMMENT ON COLUMN usuarios.pode_solicitar_viagem IS 'Legado: define se um usuário SOLICITANTE pode pedir viagens. FALSE = mensagem para falar com superior.';

CREATE TRIGGER trg_usuarios_updated_at
    BEFORE UPDATE ON usuarios
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_usuarios_role ON usuarios(role);


-- ============================================================
--  TABELA: solicitacao_viagem
--  Um solicitante pede uma viagem; o admin avalia (aceita/recusa).
--  Em caso de aceite, é gerada (ou atualizada) uma tarefa.
-- ============================================================
CREATE TABLE solicitacao_viagem (
    id                  BIGSERIAL       PRIMARY KEY,
    solicitante_id      BIGINT          NOT NULL
                            REFERENCES usuarios(id) ON DELETE RESTRICT,
    descricao_origem    VARCHAR(255)    NOT NULL,
    descricao_destino   VARCHAR(255)    NOT NULL,
    tipo_uso            VARCHAR(20)     NOT NULL
                            CHECK (tipo_uso IN ('CARGA', 'PASSAGEIRO', 'MISTO')),
    qtd_passageiros     INTEGER,
    kg_carga            DECIMAL(10, 2),
    data_viagem         DATE            NOT NULL,
    observacoes         TEXT,
    status              VARCHAR(20)     NOT NULL DEFAULT 'PENDENTE'
                            CHECK (status IN ('PENDENTE', 'ACEITA', 'RECUSADA', 'EDITADA_PENDENTE')),
    comentario_recusa   TEXT,
    tarefa_id           BIGINT
                            REFERENCES tarefa_transporte(id) ON DELETE SET NULL,
    created_at          TIMESTAMP       NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT now()
);

COMMENT ON TABLE  solicitacao_viagem                   IS 'Pedidos de viagem feitos por solicitantes autorizados';
COMMENT ON COLUMN solicitacao_viagem.solicitante_id    IS 'Usuário que fez o pedido (FK usuarios)';
COMMENT ON COLUMN solicitacao_viagem.qtd_passageiros   IS 'Quantidade de passageiros (tipo PASSAGEIRO ou MISTO)';
COMMENT ON COLUMN solicitacao_viagem.kg_carga           IS 'Peso da carga em kg (tipo CARGA ou MISTO)';
COMMENT ON COLUMN solicitacao_viagem.status             IS 'PENDENTE/EDITADA_PENDENTE → ACEITA (gera/atualiza tarefa) | RECUSADA (com comentario_recusa)';
COMMENT ON COLUMN solicitacao_viagem.comentario_recusa  IS 'Motivo da recusa, preenchido pelo admin';
COMMENT ON COLUMN solicitacao_viagem.tarefa_id          IS 'Tarefa gerada/atualizada quando a solicitação é aceita (nullable até então)';

CREATE TRIGGER trg_solicitacao_updated_at
    BEFORE UPDATE ON solicitacao_viagem
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_solicitacao_solicitante ON solicitacao_viagem(solicitante_id);
CREATE INDEX idx_solicitacao_status      ON solicitacao_viagem(status);
CREATE INDEX idx_solicitacao_data        ON solicitacao_viagem(data_viagem);
CREATE INDEX idx_solicitacao_tarefa      ON solicitacao_viagem(tarefa_id);


-- ============================================================
--  TABELA: ocorrencia_incidente
--  Ocorrências/incidentes registrados pelo motorista em rota.
-- ============================================================
CREATE TABLE ocorrencia_incidente (
    id                  BIGSERIAL       PRIMARY KEY,
    tarefa_id           BIGINT          NOT NULL
                            REFERENCES tarefa_transporte(id) ON DELETE CASCADE,
    motorista_id        BIGINT          NOT NULL
                            REFERENCES motoristas(id) ON DELETE RESTRICT,
    tipo                VARCHAR(30)     NOT NULL
                            CHECK (tipo IN ('ACIDENTE', 'AVARIA_CARGA', 'PROBLEMA_MECANICO',
                                            'ATRASO', 'DESVIO_ROTA', 'OUTRO')),
    descricao           TEXT            NOT NULL,
    localizacao         VARCHAR(255),
    status              VARCHAR(20)     NOT NULL DEFAULT 'REGISTRADA'
                            CHECK (status IN ('REGISTRADA', 'EM_ANALISE', 'RESOLVIDA')),
    comentario_admin    TEXT,
    created_at          TIMESTAMP       NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP       NOT NULL DEFAULT now()
);

COMMENT ON TABLE veiculo IS 'Cadastro de veículos';
COMMENT ON TABLE ocorrencia_incidente IS 'Ocorrências/incidentes registrados pelo motorista durante a rota';

CREATE TRIGGER trg_ocorrencia_updated_at
    BEFORE UPDATE ON ocorrencia_incidente
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE INDEX idx_ocorrencia_tarefa    ON ocorrencia_incidente(tarefa_id);
CREATE INDEX idx_ocorrencia_motorista ON ocorrencia_incidente(motorista_id);
CREATE INDEX idx_ocorrencia_status    ON ocorrencia_incidente(status);


-- ============================================================
--  DADOS DE EXEMPLO
-- ============================================================

-- Veículos
INSERT INTO veiculo (placa, modelo, marca, ano_fabricacao, tipo_uso, capacidade, status, quilometragem_atual)
VALUES
    ('BRA2E19', 'Sprinter 415', 'Mercedes-Benz', 2022, 'CARGA',      1500.00, 'DISPONIVEL', 12450.50),
    ('ROR1A23', 'Accelo 1016', 'Mercedes-Benz', 2021, 'CARGA',      8000.00, 'DISPONIVEL', 45230.00),
    ('ROR2B45', 'Master 2.3',  'Renault',        2023, 'PASSAGEIRO', 15.00,   'DISPONIVEL', 8900.00),
    ('BRA3C78', 'HR 2.5',      'Hyundai',        2020, 'CARGA',      2500.00, 'MANUTENCAO', 67120.75);

INSERT INTO motoristas
    (nome, documento_cadastro, cnh, categoria_cnh, validade_cnh, telefone, email, status,
     tipo_contrato, data_inicio_contrato, data_fim_contrato, veiculo_id)
VALUES
    ('Carlos Alberto Silva',   '123456789012', '12345678901', 'C', '2027-06-15', '(11) 99001-1111', 'carlos@email.com', 'DISPONIVEL', 'TEMPORARIO', '2026-01-01', '2026-12-31', 1),
    ('Marcos Oliveira Santos', '234567890123', '98765432109', 'E', '2029-03-01', '(11) 99002-2222', 'marcos@email.com', 'DISPONIVEL', 'EFETIVO',    '2026-03-01', NULL,        2),
    ('João Pedro Lima',        '345678901234', '11122233344', 'D', '2024-05-10', '(11) 99003-3333', 'joao@email.com',   'INATIVO',    'TEMPORARIO', '2025-01-01', '2025-12-31', NULL);

INSERT INTO tarefa_transporte
    (veiculo_id, motorista_id, descricao_origem, descricao_destino, tipo_uso, km_esperada, status_tarefa, data_agendada, data_inicio)
VALUES
    (1, 1, 'Campinas - SP', 'Manaus - AM',              'CARGA',      785.00, 'EM_ANDAMENTO', NULL,           NOW() - INTERVAL '3 hours'),
    (2, 2, 'Campinas - SP', 'Jundiaí - SP',            'CARGA',      200.00, 'AGENDADA',     CURRENT_DATE + 5, NULL),
    (3, NULL, 'Terminal Central', 'Aeroporto Internacional', 'PASSAGEIRO', 18.50, 'CONCLUIDA', NULL,           NOW() - INTERVAL '1 day');

-- Fecha a tarefa concluída, com odômetro de início/fim consistente com quilometragem_atual do veículo 3 (8900.00)
UPDATE tarefa_transporte
SET km_rodada = 19.20,
    km_inicio_odometro = 8880.80,
    km_final_odometro  = 8900.00,
    data_fim = NOW() - INTERVAL '22 hours'
WHERE id = 3;

-- Gastos de consumo
INSERT INTO gasto_consumo (veiculo_id, tarefa_id, tipo_combustivel, litros_kwh, valor_unitario, valor_total, posto_local)
VALUES
    (1, 1, 'Diesel',   120.000, 6.49, 778.80,  'Posto BR - BR-174'),
    (3, 3, 'Gasolina',  35.500, 5.89, 209.15,  'Posto Ipiranga - Centro'),
    (4, NULL, 'Diesel', 80.000, 6.49, 519.20,  'Posto Shell - Av. Principal');

-- Gastos de manutenção
INSERT INTO gasto_manutencao (veiculo_id, tipo_manutencao, descricao, valor_total, oficina, km_na_manutencao)
VALUES
    (4, 'CORRETIVA',  'Troca de correia dentada e tensor', 1850.00, 'Auto Center Brasil', 67000.00),
    (2, 'PREVENTIVA', 'Revisão 45.000 km: óleo, filtros e freios', 620.00, 'Concessionária MB', 45000.00);

-- Rastreamento (últimos pings do veículo 1 em rota)
INSERT INTO rastreamento (veiculo_id, latitude, longitude, velocidade)
VALUES
    (1, 2.8235000, -60.6758000, 87.50),
    (1, 2.1540000, -60.8932000, 92.30),
    (1, 1.6820000, -61.2145000, 78.00);

-- Ocorrência de exemplo (motorista 1, tarefa 1 - em andamento)
INSERT INTO ocorrencia_incidente (tarefa_id, motorista_id, tipo, descricao, localizacao, status)
VALUES
    (1, 1, 'ATRASO', 'Trânsito intenso na BR-174 por obras na pista, previsão de atraso de 40 min.', 'BR-174, km 180', 'REGISTRADA');

-- Usuários locais — SENHAS ABAIXO SÃO HASHES BCRYPT REAIS E VERIFICADOS (custo 10).
-- godmin / godsecret            -> SUPER_ADMIN
-- secretario.ti / secretario123 -> SOLICITANTE (pode solicitar)
-- estagiario.ti / estagio123    -> SOLICITANTE (NÃO pode solicitar)
-- IMPORTANTE: troque estas senhas assim que possível em um ambiente real —
-- elas estão aqui só para permitir o primeiro acesso em desenvolvimento.
INSERT INTO usuarios (login, senha, nome, role, ativo, pode_solicitar_viagem)
VALUES
    ('godmin',           '$2b$10$Ffql6HL2YYEevsGRoqoqKu7NHWkTN.KNYyn97Y9Y3hQ9UMpPs7tTS', 'Super Administrador', 'SUPER_ADMIN', TRUE, TRUE),
    ('secretario.ti',  '$2b$10$C4aL.4a/kkI9Cv2S7ZoJ2uqhcCsaLga7yx4zdlvSN7Cpiva3Pghke', 'Secretário de TI',  'SOLICITANTE', TRUE, TRUE),
    ('estagiario.ti',  '$2b$10$qVp0.2z46czMM2btrBFq6.ReJdEpCQ45acCVaxt8uDJssZNumWQbq', 'Estagiário de TI',     'SOLICITANTE', TRUE, FALSE);

-- Solicitações de viagem de exemplo (uma pendente, uma já aceita e vinculada à tarefa 2)
INSERT INTO solicitacao_viagem
    (solicitante_id, descricao_origem, descricao_destino, tipo_uso, kg_carga, data_viagem, observacoes, status, tarefa_id)
VALUES
    (2, 'TI - Sede', 'Almoxarifado Central', 'CARGA', 350.00, CURRENT_DATE + 6,
     'Transporte de material de expediente para o almoxarifado.', 'PENDENTE', NULL),
    (2, 'Campinas - SP', 'Jundiaí - SP', 'CARGA', 500.00, CURRENT_DATE + 5,
     'Entrega de equipamentos ao polo de Jundiaí.', 'ACEITA', 2);


-- ============================================================
--  VIEWS ÚTEIS PARA RELATÓRIOS
-- ============================================================

-- Resumo financeiro por veículo
CREATE OR REPLACE VIEW vw_custo_total_por_veiculo AS
SELECT
    v.id,
    v.placa,
    v.modelo,
    v.status,
    COALESCE(SUM(gc.valor_total), 0)  AS total_combustivel,
    COALESCE(SUM(gm.valor_total), 0)  AS total_manutencao,
    COALESCE(SUM(gc.valor_total), 0) +
    COALESCE(SUM(gm.valor_total), 0)  AS custo_total
FROM veiculo v
LEFT JOIN gasto_consumo    gc ON gc.veiculo_id = v.id
LEFT JOIN gasto_manutencao gm ON gm.veiculo_id = v.id
GROUP BY v.id, v.placa, v.modelo, v.status;

-- Última posição conhecida de cada veículo
CREATE OR REPLACE VIEW vw_ultima_posicao_veiculo AS
SELECT DISTINCT ON (r.veiculo_id)
    v.placa,
    v.modelo,
    v.status,
    r.latitude,
    r.longitude,
    r.velocidade,
    r.data_hora AS ultima_atualizacao
FROM rastreamento r
JOIN veiculo v ON v.id = r.veiculo_id
ORDER BY r.veiculo_id, r.data_hora DESC;

-- Tarefas em andamento/agendadas, agora com motorista, tipo_uso e data_agendada.
-- [MELHORIA] veiculo agora em LEFT JOIN: desde que veiculo_id ficou opcional (tarefa
-- pode nascer sem veículo), um INNER JOIN aqui escondia essas tarefas da view.
CREATE OR REPLACE VIEW vw_tarefas_ativas AS
SELECT
    t.id                  AS tarefa_id,
    v.placa,
    v.modelo,
    m.nome                AS motorista,
    t.descricao_origem    AS origem,
    t.descricao_destino   AS destino,
    t.tipo_uso,
    t.km_esperada,
    t.status_tarefa,
    t.data_agendada,
    t.data_inicio
FROM tarefa_transporte t
LEFT JOIN veiculo v              ON v.id = t.veiculo_id
LEFT JOIN motoristas m ON m.id = t.motorista_id
WHERE t.status_tarefa IN ('AGENDADA', 'EM_ANDAMENTO')
ORDER BY t.data_agendada NULLS FIRST, t.data_inicio;


CREATE OR REPLACE VIEW vw_motoristas_cnh_alerta AS
SELECT
    id, nome, documento_cadastro, cnh, categoria_cnh, validade_cnh, status,
    CASE
        WHEN validade_cnh < CURRENT_DATE                        THEN 'VENCIDA'
        WHEN validade_cnh < CURRENT_DATE + INTERVAL '30 days'    THEN 'VENCE_EM_30_DIAS'
        ELSE 'OK'
    END AS situacao_cnh
FROM motoristas
ORDER BY validade_cnh;


CREATE OR REPLACE VIEW vw_solicitacoes_pendentes AS
SELECT
    s.id,
    u.nome AS solicitante,
    s.descricao_origem,
    s.descricao_destino,
    s.tipo_uso,
    s.data_viagem,
    s.status,
    s.created_at
FROM solicitacao_viagem s
JOIN usuarios u ON u.id = s.solicitante_id
WHERE s.status IN ('PENDENTE', 'EDITADA_PENDENTE')
ORDER BY s.data_viagem;
