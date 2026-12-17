package com.loumerim.demo.service;

import com.loumerim.demo.model.enums.AcaoAudit;
import com.loumerim.demo.model.AuditLog;
import com.loumerim.demo.model.enums.EntidadeAudit;
import com.loumerim.demo.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

/**
 * Central service for writing and querying audit log entries.
 *
 * <p>The {@link #registrar(String, String, AcaoAudit, EntidadeAudit, String, String)}
 * method is the single entry point used by controllers, the
 * {@link AuditoriaInterceptor} and the {@code AuditAuthLogger}. It runs in a
 * new transaction so that a failure in the audited business operation never
 * rolls back the audit trail.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository repository;

    /**
     * Persists a new audit log entry.
     *
     * @param usuario    login or documento de cadastro of whoever did the action
     * @param role       role of the user (may be {@code null} for anonymous)
     * @param acao       what was done
     * @param entidade   which entity type was affected
     * @param entidadeId identifier of the affected entity (may be {@code null})
     * @param detalhes   JSON payload or human-readable description
     */
    @SuppressWarnings("null")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registrar(String usuario,
                          String role,
                          AcaoAudit acao,
                          EntidadeAudit entidade,
                          String entidadeId,
                          String detalhes) {

        String ip = getClientIp();

        AuditLog logEntry = AuditLog.builder()
                .usuario(usuario)
                .role(role)
                .acao(acao != null ? acao.name() : null)
                .entidade(entidade != null ? entidade.name() : null)
                .entidadeId(entidadeId)
                .detalhes(detalhes)
                .ip(ip)
                .build();

        repository.save(logEntry);

        log.info("AUDIT | usuario={} | role={} | acao={} | entidade={} | id={} | ip={} | detalhes={}",
                usuario, role,
                acao != null ? acao.name() : null,
                entidade != null ? entidade.name() : null,
                entidadeId, ip, detalhes);
    }

    /** Returns every audit entry, newest first. */
    @Transactional(readOnly = true)
    public List<AuditLog> listarTodos() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    /** Returns every audit entry for the given entity type, newest first. */
    @Transactional(readOnly = true)
    public List<AuditLog> listarPorEntidade(String entidade) {
        return repository.findByEntidadeOrderByCreatedAtDesc(entidade);
    }

    /** Returns every audit entry performed by the given user, newest first. */
    @Transactional(readOnly = true)
    public List<AuditLog> listarPorUsuario(String usuario) {
        return repository.findByUsuarioOrderByCreatedAtDesc(usuario);
    }

    /** Returns every audit entry matching the given action, newest first. */
    @Transactional(readOnly = true)
    public List<AuditLog> listarPorAcao(String acao) {
        return repository.findByAcaoOrderByCreatedAtDesc(acao);
    }

    /**
     * Best-effort extraction of the client IP address from the current request.
     *
     * <p>Prefers the {@code X-Forwarded-For} header (taking the first hop) so
     * that the real client IP is preserved when running behind a reverse proxy
     * or load balancer; falls back to {@link HttpServletRequest#getRemoteAddr()}.
     * Returns {@code null} when no request is bound to the current thread
     * (e.g. asynchronous or scheduled invocations).</p>
     */
    private String getClientIp() {
        try {
            ServletRequestAttributes attributes =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes == null) {
                return null;
            }
            HttpServletRequest request = attributes.getRequest();

            String xForwardedFor = request.getHeader("X-Forwarded-For");
            if (xForwardedFor != null && !xForwardedFor.isBlank()) {
                // X-Forwarded-For may contain a comma-separated chain of proxies;
                // the left-most value is the original client.
                return xForwardedFor.split(",")[0].trim();
            }
            return request.getRemoteAddr();
        } catch (Exception e) {
            log.debug("Could not extract client IP from request context", e);
            return null;
        }
    }
}
