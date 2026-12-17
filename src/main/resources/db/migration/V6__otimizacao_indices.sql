-- ============================================================
--  V6 — Otimização de índices
--
--  Análise do esquema (V1–V5) concluiu que ele já está bem normalizado:
--  não há tabelas órfãs nem colunas comprovadamente sem uso. Os ajustes
--  abaixo são de PERFORMANCE — índices carregam apenas metadados (nenhum
--  dado de negócio é removido) e todas as mudanças são reversíveis.
-- ============================================================

-- ------------------------------------------------------------
--  1) Rota da viagem: RastreamentoService.rotaDaViagem lê via
--     findByTarefaIdOrderByDataHoraAsc — filtra por tarefa_id E ORDENA por
--     data_hora. O índice antigo cobria só (tarefa_id); o composto abaixo
--     serve filtro + ordenação numa varredura só (e ainda cobre o FK,
--     por ter tarefa_id como coluna líder).
-- ------------------------------------------------------------
DROP INDEX IF EXISTS idx_rastreamento_tarefa;
CREATE INDEX idx_rastreamento_tarefa_data ON rastreamento(tarefa_id, data_hora);

-- ------------------------------------------------------------
--  2) Índices de baixíssima seletividade em colunas de enum com poucos
--     valores distintos (2–3). O planejador do PostgreSQL prefere varredura
--     sequencial a usar um índice tão pouco seletivo, então eles só geravam
--     custo de escrita/manutenção. As buscas por esses campos sempre vêm
--     acompanhadas de status/veículo, que têm índices próprios.
--       - tarefa_transporte.tipo_uso   → 3 valores (CARGA/PASSAGEIRO/MISTO)
--       - motoristas.tipo_contrato     → 2 valores (EFETIVO/TEMPORARIO)
-- ------------------------------------------------------------
DROP INDEX IF EXISTS idx_tarefa_tipo_uso;
DROP INDEX IF EXISTS idx_motorista_tipo_contrato;
