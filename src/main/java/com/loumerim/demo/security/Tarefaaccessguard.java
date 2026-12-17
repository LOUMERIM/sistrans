package com.loumerim.demo.security;

import com.loumerim.demo.repository.TarefaTransporteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class Tarefaaccessguard {

    private final TarefaTransporteRepository tarefaRepository;

    public boolean ehDoMotorista(Long tarefaId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        String email = authentication.getName();
        return tarefaRepository.existsByIdAndMotoristaEmailIgnoreCase(tarefaId, email);
    }
}
