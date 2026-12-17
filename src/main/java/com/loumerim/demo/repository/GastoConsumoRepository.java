package com.loumerim.demo.repository;

import com.loumerim.demo.model.GastoConsumo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface GastoConsumoRepository extends JpaRepository<GastoConsumo, Long> {

    /**
     * IMPORTANTE: Todas as queries usam LEFT JOIN FETCH para carregar veículo, tarefa
     * e motorista, evitando LazyInitializationException ao serializar GastoConsumoResponse.
     */
    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista order by g.dataAbastecimento desc")
    List<GastoConsumo> findAllWithRelations();

    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista where g.id = :id")
    Optional<GastoConsumo> findByIdWithRelations(Long id);

    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista where g.veiculo.id = :veiculoId order by g.dataAbastecimento desc")
    List<GastoConsumo> findByVeiculoIdWithRelations(Long veiculoId);

    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista where g.tarefa.id = :tarefaId order by g.dataAbastecimento desc")
    List<GastoConsumo> findByTarefaIdWithRelations(Long tarefaId);

    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista where lower(g.motorista.email) = lower(:email) order by g.dataAbastecimento desc")
    List<GastoConsumo> findByMotoristaEmailWithRelations(@Param("email") String email);

    // Abastecimentos que têm ou já tiveram recibo (para a aba admin "Recibo de Combustível").
    @Query("select g from GastoConsumo g left join fetch g.veiculo left join fetch g.tarefa left join fetch g.motorista where g.reciboExpiraEm is not null order by g.dataAbastecimento desc")
    List<GastoConsumo> findComRecibo();

    // Zera a imagem (não a linha) dos recibos vencidos — chamado pelo job de retenção.
    @Modifying
    @Query("update GastoConsumo g set g.reciboImagem = null, g.reciboContentType = null where g.reciboExpiraEm < :hoje and g.reciboImagem is not null")
    int expurgarRecibosVencidos(@Param("hoje") LocalDate hoje);

    // Mantidos para compatibilidade (sem JOIN FETCH)
    List<GastoConsumo> findByVeiculoId(Long veiculoId);
    List<GastoConsumo> findByTarefaId(Long tarefaId);
}
