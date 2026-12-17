-- ============================================================
--  V12 — BUG: cancelar uma viagem EM_ANDAMENTO liberava o veículo de volta
--  pra DISPONIVEL, mas nunca o motorista (TarefaTransporteService.cancelar
--  só chamava veiculo.setStatus(DISPONIVEL), nunca motorista.finalizarRota()).
--  Corrigido no código 
-- ============================================================

UPDATE motoristas
   SET status = 'DISPONIVEL'
 WHERE status = 'EM_ROTA'
   AND NOT EXISTS (
       SELECT 1 FROM tarefa_transporte t
        WHERE t.motorista_id = motoristas.id
          AND t.status_tarefa = 'EM_ANDAMENTO'
   );
