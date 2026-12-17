package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AdminLoginRequest;
import com.loumerim.demo.dto.request.DefinirSenhaMotoristaRequest;
import com.loumerim.demo.dto.request.MotoristaLoginRequest;
import com.loumerim.demo.dto.request.UnifiedLoginRequest;
import com.loumerim.demo.dto.response.LoginResponse;
import com.loumerim.demo.exception.CredenciaisInvalidasException;
import com.loumerim.demo.config.AuditAuthLogger;
import com.loumerim.demo.security.JwtService;
import com.loumerim.demo.security.TokenDenylist;
import com.loumerim.demo.service.AdminAuthService;
import com.loumerim.demo.service.MotoristaAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AdminAuthService adminAuthService;
    private final MotoristaAuthService motoristaAuthService;
    private final AuditAuthLogger auditAuthLogger;
    private final JwtService jwtService;
    private final TokenDenylist tokenDenylist;

    /**
     * SEC-10: logout server-side — revoga o token apresentado (pelo seu jti) até
     * o fim natural do prazo, para que não valha mais mesmo sem expirar.
     */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                var claims = jwtService.validarEExtrairClaims(header.substring(7));
                long exp = claims.getExpiration() != null
                        ? claims.getExpiration().getTime()
                        : System.currentTimeMillis();
                tokenDenylist.revogar(claims.getId(), exp);
            } catch (Exception ignore) {
                // Token inválido/expirado: nada a revogar.
            }
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody UnifiedLoginRequest request) {
        String loginSemEspacos = request.login() == null ? null : request.login().replaceAll("\\s+", "");

        try {
            var adminReq = new AdminLoginRequest(loginSemEspacos, request.senha() != null ? request.senha() : "");
            var resp = adminAuthService.autenticar(adminReq);
            auditAuthLogger.logLoginAttempt(loginSemEspacos, true, resp.role(), null);
            return ResponseEntity.ok(resp);
        } catch (CredenciaisInvalidasException adminEx) {
            try {
                var motoristaReq = new MotoristaLoginRequest(loginSemEspacos, request.senha());
                var resp = motoristaAuthService.autenticar(motoristaReq);
                auditAuthLogger.logLoginAttempt(loginSemEspacos, true, "MOTORISTA", null);
                return ResponseEntity.ok(resp);
            } catch (Exception motoristaEx) {
                auditAuthLogger.logLoginAttempt(loginSemEspacos, false, "DESCONHECIDO", null);
                throw motoristaEx;
            }
        }
    }

    /**
     * PATCH /api/auth/motorista/senha — primeiro acesso do motorista define
     * sua senha. Usado pelo app WEB (features/auth/motorista-primeiro-acesso
     * — motoristas também podem logar pelo navegador, não só pelo mobile).
     * O app mobile usa o equivalente em /api/externo/auth/senha — mesmo
     * serviço por baixo, dois pontos de entrada porque os dois clientes
     * (web e mobile) continuam existindo em paralelo.
     */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PatchMapping("/motorista/senha")
    public ResponseEntity<Void> definirSenhaPrimeiroAcesso(
        Authentication authentication,
        @Valid @RequestBody DefinirSenhaMotoristaRequest request) {
        motoristaAuthService.definirSenhaPrimeiroAcesso(authentication.getName(), request.senha());
        return ResponseEntity.noContent().build();
    }
}