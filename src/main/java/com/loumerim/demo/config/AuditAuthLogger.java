package com.loumerim.demo.config;

import com.loumerim.demo.model.enums.AcaoAudit;
import com.loumerim.demo.model.enums.EntidadeAudit;
import com.loumerim.demo.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Dedicated logger for authentication events.
 *
 * <p>Authentication cannot be audited through {@link com.loumerim.demo.service.AuditoriaInterceptor}
 * because login attempts happen on the {@code /api/auth/**} paths, which are
 * explicitly excluded from the interceptor. This component is therefore
 * invoked by the authentication flow itself (e.g. inside an
 * {@code AuthenticationFailureHandler} / {@code AuthenticationSuccessHandler}
 * or the login controller) to record each attempt.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AuditAuthLogger {

    private final AuditLogService auditLogService;

    /**
     * Records a login attempt — successful or not — in the audit trail.
     *
     * @param login   the login (or documento de cadastro) attempted
     * @param success whether the authentication succeeded
     * @param role    the role granted on success (may be {@code null} on failure)
     * @param ip      the IP address of the requester (may be {@code null})
     */
    public void logLoginAttempt(String login, boolean success, String role, String ip) {
        AcaoAudit acao = success ? AcaoAudit.LOGIN_SUCCESS : AcaoAudit.LOGIN_FAILURE;
        String detalhes = success ? "Login bem-sucedido" : "Falha no login";

        try {
            auditLogService.registrar(login, role, acao, EntidadeAudit.AUTH, null, detalhes);
        } catch (Exception e) {
            // Authentication auditing must never break the login flow.
            log.warn("Failed to write login audit entry for '{}': {}", login, e.getMessage());
        }
    }
}
