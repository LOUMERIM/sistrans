package com.loumerim.demo.repository;

import com.loumerim.demo.model.SolicitacaoViagem;
import com.loumerim.demo.model.enums.StatusSolicitacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SolicitacaoViagemRepository extends JpaRepository<SolicitacaoViagem, Long> {

    /**
     * Todas as queries de listagem usam LEFT JOIN FETCH para carregar
     * 'solicitante', 'tarefa' e 'paradas' já no SELECT, evitando
     * LazyInitializationException na serialização do DTO
     * (spring.jpa.open-in-view=false).
     *
     * <p>As paradas também são trazidas no SELECT porque agora são EAGER
     * (a UI precisa delas para exibir a rota Origem → Parada → Destino).</p>
     */

    @Query("select distinct s from SolicitacaoViagem s " +
           "left join fetch s.solicitante " +
           "left join fetch s.tarefa " +
           "left join fetch s.paradas " +
           "where s.solicitante.id = :solicitanteId " +
           "order by s.createdAt desc")
    List<SolicitacaoViagem> findBySolicitanteIdOrderByCreatedAtDesc(Long solicitanteId);

    @Query("select distinct s from SolicitacaoViagem s " +
           "left join fetch s.solicitante " +
           "left join fetch s.tarefa " +
           "left join fetch s.paradas " +
           "where s.status = :status " +
           "order by s.createdAt desc")
    List<SolicitacaoViagem> findByStatusOrderByCreatedAtDesc(StatusSolicitacao status);

    @Query("select distinct s from SolicitacaoViagem s " +
           "left join fetch s.solicitante " +
           "left join fetch s.tarefa " +
           "left join fetch s.paradas " +
           "order by s.createdAt desc")
    List<SolicitacaoViagem> findAllByOrderByCreatedAtDesc();

    @Query("select distinct s from SolicitacaoViagem s " +
           "left join fetch s.solicitante " +
           "left join fetch s.tarefa " +
           "left join fetch s.paradas " +
           "where s.id = :id")
    Optional<SolicitacaoViagem> findByIdWithRelations(Long id);

    long countByStatus(StatusSolicitacao status);

    /** Conta solicitações já avaliadas (ACEITA + RECUSADA) — "concluídas". */
    @Query("select count(s) from SolicitacaoViagem s where s.status <> 'PENDENTE'")
    long countConcluidas();
}
