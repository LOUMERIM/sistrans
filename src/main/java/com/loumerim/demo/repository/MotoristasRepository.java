package com.loumerim.demo.repository;

import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.enums.StatusMotorista;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MotoristasRepository extends JpaRepository<Motoristas, Long> {

    /** Login do motorista e identidade interna (subject do JWT), por e-mail — case-insensitive. */
    Optional<Motoristas> findByEmailIgnoreCase(String email);

    Optional<Motoristas> findByCnh(String cnh);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByCnh(String cnh);

    List<Motoristas> findByStatus(StatusMotorista status);

    @Query("""
        SELECT m FROM Motoristas m
        WHERE m.tipoContrato = 'EFETIVO'
           OR (m.tipoContrato = 'TEMPORARIO' AND m.dataInicioContrato <= :hoje)
          AND (m.dataFimContrato IS NULL OR m.dataFimContrato >= :hoje)
        ORDER BY m.nome
    """)
    List<Motoristas> findContratosVigentes(LocalDate hoje);

    @Query("""
        SELECT m FROM Motoristas m
        WHERE m.tipoContrato = 'TEMPORARIO'
          AND m.dataFimContrato IS NOT NULL
          AND m.dataFimContrato < :hoje
        ORDER BY m.dataFimContrato DESC
    """)
    List<Motoristas> findContratosVencidos(LocalDate hoje);

    @Query("""
        SELECT m FROM Motoristas m
        WHERE m.status = 'DISPONIVEL'
          AND (
            m.tipoContrato = 'EFETIVO'
            OR (m.tipoContrato = 'TEMPORARIO' AND m.dataInicioContrato <= :hoje)
          )
          AND (m.dataFimContrato IS NULL OR m.dataFimContrato >= :hoje)
          AND m.validadeCnh >= :hoje
        ORDER BY m.nome
    """)
    List<Motoristas> findDisponiveisComContratoAtivo(LocalDate hoje);

    @Query("""
        SELECT CASE WHEN COUNT(m) > 0 THEN TRUE ELSE FALSE END
        FROM Motoristas m
        WHERE lower(m.email) = lower(:email) AND m.veiculoAtual.id = :veiculoId
    """)
    boolean existsByEmailIgnoreCaseAndVeiculoAtualId(String email, Long veiculoId);
}
