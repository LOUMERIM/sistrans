package com.loumerim.demo.repository;

import com.loumerim.demo.model.GastoManutencao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface GastoManutencaoRepository extends JpaRepository<GastoManutencao, Long> {

    /**
     * IMPORTANTE: Todas as queries usam LEFT JOIN FETCH para carregar o veículo,
     * evitando LazyInitializationException ao serializar GastoManutencaoResponse.
     */
    @Query("select g from GastoManutencao g left join fetch g.veiculo order by g.dataManutencao desc")
    List<GastoManutencao> findAllWithVeiculo();

    @Query("select g from GastoManutencao g left join fetch g.veiculo where g.id = :id")
    Optional<GastoManutencao> findByIdWithVeiculo(Long id);

    @Query("select g from GastoManutencao g left join fetch g.veiculo where g.veiculo.id = :veiculoId order by g.dataManutencao desc")
    List<GastoManutencao> findByVeiculoIdWithVeiculo(Long veiculoId);

    // Mantido para compatibilidade (sem JOIN FETCH)
    List<GastoManutencao> findByVeiculoId(Long veiculoId);
}
