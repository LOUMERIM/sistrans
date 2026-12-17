package com.loumerim.demo.security;

import com.loumerim.demo.repository.MotoristasRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Access guard de Veículo usado nos @PreAuthorize dos endpoints de veículo.
 *
 * Regra: um MOTORISTA só enxerga o veículo que está atrelado a ele (veiculoAtual).
 * ADMIN e SUPER_ADMIN são autorizados pelas próprias regras de role, sem passar por aqui.
 */

@Component("veiculoaccessguard")
@RequiredArgsConstructor
public class VeiculoAccessGuard {

    private final MotoristasRepository motoristaRepository;

    public boolean ehDoMotorista(Long veiculoId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }
        String email = authentication.getName();
        return motoristaRepository.existsByEmailIgnoreCaseAndVeiculoAtualId(email, veiculoId);
    }
}
