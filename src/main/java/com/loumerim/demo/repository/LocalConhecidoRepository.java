package com.loumerim.demo.repository;

import com.loumerim.demo.model.LocalConhecido;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocalConhecidoRepository extends JpaRepository<LocalConhecido, Long> {
    List<LocalConhecido> findByAtivoTrue();

    Optional<LocalConhecido> findByChave(String chave);

    List<LocalConhecido> findByOrigem(String origem);
}
