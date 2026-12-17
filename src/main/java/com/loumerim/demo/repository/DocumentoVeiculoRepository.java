package com.loumerim.demo.repository;

import com.loumerim.demo.model.DocumentoVeiculo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;

public interface DocumentoVeiculoRepository extends JpaRepository<DocumentoVeiculo, Long> {

    @Query("SELECT d FROM DocumentoVeiculo d JOIN FETCH d.veiculo ORDER BY d.dataVencimento ASC")
    List<DocumentoVeiculo> findAllWithVeiculo();

    @Query("SELECT d FROM DocumentoVeiculo d JOIN FETCH d.veiculo WHERE d.veiculo.id = :veiculoId ORDER BY d.dataVencimento ASC")
    List<DocumentoVeiculo> findByVeiculoIdWithVeiculo(@Param("veiculoId") Long veiculoId);

    @Query("SELECT d FROM DocumentoVeiculo d JOIN FETCH d.veiculo WHERE d.dataVencimento <= :limite ORDER BY d.dataVencimento ASC")
    List<DocumentoVeiculo> findVencendoAte(@Param("limite") LocalDate limite);
}