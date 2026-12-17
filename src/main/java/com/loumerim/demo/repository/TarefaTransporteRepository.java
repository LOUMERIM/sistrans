package com.loumerim.demo.repository;

import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.StatusTarefa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface TarefaTransporteRepository extends JpaRepository<TarefaTransporte, Long> {

    List<TarefaTransporte> findByStatusTarefa(StatusTarefa status);

    List<TarefaTransporte> findByVeiculoId(Long veiculoId);

    @Query("select distinct t from TarefaTransporte t left join fetch t.veiculo v left join fetch t.motorista m")
    List<TarefaTransporte> findAllWithRelations();

    @Query("select distinct t from TarefaTransporte t left join fetch t.veiculo v left join fetch t.motorista m where t.statusTarefa = :status")
    List<TarefaTransporte> findByStatusTarefaWithRelations(StatusTarefa status);

    @Query("select distinct t from TarefaTransporte t left join fetch t.veiculo v left join fetch t.motorista m where v.id = :veiculoId")
    List<TarefaTransporte> findByVeiculoIdWithRelations(Long veiculoId);

    @Query("select distinct t from TarefaTransporte t left join fetch t.veiculo v left join fetch t.motorista m where m.id = :motoristaId")
    List<TarefaTransporte> findByMotoristaIdWithRelations(Long motoristaId);

    @Query("select distinct t from TarefaTransporte t left join fetch t.veiculo v left join fetch t.motorista m where t.id = :id")
    Optional<TarefaTransporte> findByIdWithRelations(Long id);

    boolean existsByIdAndMotoristaEmailIgnoreCase(Long id, String email);

    /**
     * Viagens que podem ter chat: as que já têm motorista atribuído e ainda estão
     * agendadas ou em andamento. O join (não left join) com motorista já descarta
     * as viagens sem motorista.
     */
    @Query("""
        select distinct t from TarefaTransporte t
        join fetch t.motorista m
        left join fetch t.veiculo v
        where t.statusTarefa in :status
    """)
    List<TarefaTransporte> findParaChat(List<StatusTarefa> status);

    @Query("""
        select distinct t from TarefaTransporte t
        join fetch t.motorista m
        left join fetch t.veiculo v
        where t.statusTarefa in :status and lower(m.email) = lower(:email)
    """)
    List<TarefaTransporte> findParaChatDoMotorista(String email, List<StatusTarefa> status);
}
