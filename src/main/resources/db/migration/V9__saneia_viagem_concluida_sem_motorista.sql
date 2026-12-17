-- ============================================================
--  V9 — BUG-05: viagem CONCLUÍDA não pode ficar sem motorista.
--
--  A regra passou a ser validada na conclusão (TarefaTransporteService.concluir).
--  Aqui saneamos os registros históricos inconsistentes (ex.: a viagem #3 do
--  seed, que estava CONCLUIDA com motorista_id nulo): atribui um motorista
--  válido existente, para o dado ficar coerente com a nova regra.
--
--  Se nenhum motorista existir, não faz nada (não quebra).
-- ============================================================

UPDATE tarefa_transporte
   SET motorista_id = (SELECT id FROM motoristas ORDER BY id LIMIT 1)
 WHERE status_tarefa = 'CONCLUIDA'
   AND motorista_id IS NULL
   AND EXISTS (SELECT 1 FROM motoristas);
