package com.loumerim.demo.repository;

import com.loumerim.demo.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByLogin(String login);
    
    Optional<Usuario> findByLoginAndAtivoTrue(String login);

    boolean existsByLogin(String login);
}
