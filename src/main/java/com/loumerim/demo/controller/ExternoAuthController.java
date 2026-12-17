package com.loumerim.demo.controller;

import com.loumerim.demo.config.AuditAuthLogger;
import com.loumerim.demo.dto.request.DefinirSenhaMotoristaRequest;
import com.loumerim.demo.dto.request.MotoristaLoginRequest;
import com.loumerim.demo.dto.response.LoginResponse;
import com.loumerim.demo.service.MotoristaAuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Autenticação exclusiva do app do motorista, sob /api/externo — namespace
 * dedicado ao que o app mobile usa, pensado pra ficar isolável por path num
 * único Ingress (sem precisar de host/Ingress separado): tudo que o mobile
 * chama vive só aqui embaixo, nada de /api/auth (admin) fica alcançável por
 * este prefixo.
 */
@RestController
@RequestMapping("/api/externo/auth")
@RequiredArgsConstructor
public class ExternoAuthController {

    private final MotoristaAuthService motoristaAuthService;
    private final AuditAuthLogger auditAuthLogger;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody MotoristaLoginRequest request) {
        try {
            var resp = motoristaAuthService.autenticar(request);
            auditAuthLogger.logLoginAttempt(request.email(), true, "MOTORISTA", null);
            return ResponseEntity.ok(resp);
        } catch (Exception e) {
            auditAuthLogger.logLoginAttempt(request.email(), false, "MOTORISTA", null);
            throw e;
        }
    }

    /** Primeiro acesso do motorista define sua senha. */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PatchMapping("/senha")
    public ResponseEntity<Void> definirSenhaPrimeiroAcesso(
            Authentication authentication,
            @Valid @RequestBody DefinirSenhaMotoristaRequest request) {
        motoristaAuthService.definirSenhaPrimeiroAcesso(authentication.getName(), request.senha());
        return ResponseEntity.noContent().build();
    }
}
