package com.loumerim.demo.repository;

import com.loumerim.demo.model.OcorrenciaIncidente;
import com.loumerim.demo.model.enums.StatusOcorrencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface OcorrenciaIncidenteRepository extends JpaRepository<OcorrenciaIncidente, Long> {

    @Query("select o from OcorrenciaIncidente o left join fetch o.tarefa t left join fetch o.motorista m left join fetch t.veiculo v order by o.createdAt desc")
    List<OcorrenciaIncidente> findAllWithRelations();

    @Query("select o from OcorrenciaIncidente o left join fetch o.tarefa t left join fetch o.motorista m left join fetch t.veiculo v where o.motorista.id = :motoristaId order by o.createdAt desc")
    List<OcorrenciaIncidente> findByMotoristaIdWithRelations(Long motoristaId);

    @Query("select o from OcorrenciaIncidente o left join fetch o.tarefa t left join fetch o.motorista m left join fetch t.veiculo v where o.id = :id")
    Optional<OcorrenciaIncidente> findByIdWithRelations(Long id);

    long countByStatus(StatusOcorrencia status);
}
