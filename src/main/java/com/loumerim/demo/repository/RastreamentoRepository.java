package com.loumerim.demo.repository;

import com.loumerim.demo.model.Rastreamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface RastreamentoRepository extends JpaRepository<Rastreamento, Long> {

    List<Rastreamento> findByVeiculoIdOrderByDataHoraDesc(Long veiculoId);

    /** Rota persistida de uma viagem, em ordem cronológica. */
    List<Rastreamento> findByTarefaIdOrderByDataHoraAsc(Long tarefaId);

    /** SEC-07/SEC-12: expurgo de pontos de GPS anteriores a uma data (retenção LGPD). */
    @Modifying
    @Query("DELETE FROM Rastreamento r WHERE r.dataHora < :limite")
    int deleteByDataHoraBefore(@Param("limite") LocalDateTime limite);
}
