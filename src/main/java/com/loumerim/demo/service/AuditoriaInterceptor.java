package com.loumerim.demo.service;

import com.loumerim.demo.model.enums.AcaoAudit;
import com.loumerim.demo.model.enums.EntidadeAudit;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;

import org.springframework.lang.NonNull;
import org.springframework.lang.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;

/**
 * Intercepts mutating HTTP requests and automatically writes an audit log
 * entry for each successful create / update / delete operation.
 *
 * <p>Reads ({@code GET}) are skipped because they do not change state. Only
 * responses with a {@code 2xx} status are audited so that failed mutations
 * do not pollute the trail.</p>
 *
 * <p>The entity type is inferred from the first path segment of the request
 * URL (e.g. {@code /api/veiculos} → {@link EntidadeAudit#VEICULO}). The
 * affected entity id, when present as a path variable, is captured as well.</p>
 */
@Slf4j
@Component
public class AuditoriaInterceptor implements HandlerInterceptor {

    /** Request attribute keys used to carry data from preHandle to afterCompletion. */
    private static final String ATTR_HTTP_METHOD   = "auditoria.httpMethod";
    private static final String ATTR_REQUEST_PATH  = "auditoria.requestPath";
    private static final String ATTR_USER          = "auditoria.usuario";
    private static final String ATTR_ROLE          = "auditoria.role";

    /** Maps a URL path segment to the audited entity type. */
    private static final Map<String, EntidadeAudit> PATH_TO_ENTIDADE = Map.of(
            "veiculos",     EntidadeAudit.VEICULO,
            "motoristas",   EntidadeAudit.MOTORISTA,
            "tarefas",      EntidadeAudit.TAREFA,
            "solicitacoes", EntidadeAudit.SOLICITACAO,
            "ocorrencias",  EntidadeAudit.OCORRENCIA,
            "usuarios",     EntidadeAudit.USUARIO,
            "manutencoes",  EntidadeAudit.MANUTENCAO,
            "combustiveis", EntidadeAudit.COMBUSTIVEL
    );

    private final AuditLogService auditLogService;

    /**
     * Constructor injection (we cannot rely on {@code @RequiredArgsConstructor}
     * here because the interceptor is a {@link HandlerInterceptor} and Spring
     * instantiates it through the config registry as well).
     *
     * @param auditLogService the service used to persist audit entries
     */
    public AuditoriaInterceptor(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    @Override
    public boolean preHandle(@NonNull HttpServletRequest request,
                             @NonNull  HttpServletResponse response,
                             @NonNull  Object handler) {

        // Only audit handler methods (REST controllers). Static resource
        // handlers and error dispatches are ignored.
        if (!(handler instanceof HandlerMethod)) {
            return true;
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String usuario = extractUsuario(authentication);
        String role = extractRole(authentication);

        request.setAttribute(ATTR_HTTP_METHOD, request.getMethod());
        request.setAttribute(ATTR_REQUEST_PATH, request.getRequestURI());
        request.setAttribute(ATTR_USER, usuario);
        request.setAttribute(ATTR_ROLE, role);

        return true;
    }

    @Override
    public void afterCompletion(@NonNull HttpServletRequest request,
                                @NonNull HttpServletResponse response,
                                @NonNull Object handler,
                                @Nullable Exception ex) {

        String method = (String) request.getAttribute(ATTR_HTTP_METHOD);
        // Nothing was captured in preHandle — nothing to do.
        if (method == null) {
            return;
        }

        // Skip safe read operations.
        if ("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method) || "OPTIONS".equalsIgnoreCase(method)) {
            return;
        }

        // Only audit successful (2xx) requests; failures and errors are ignored
        // so the trail reflects what actually changed in the system.
        int status = response.getStatus();
        if (status < 200 || status >= 300) {
            return;
        }

        AcaoAudit acao = mapMethodToAcao(method);
        if (acao == null) {
            return;
        }

        String path = (String) request.getAttribute(ATTR_REQUEST_PATH);
        EntidadeAudit entidade = extractEntidade(path);
        if (entidade == null) {
            // Unknown / unmapped entity — skip silently to avoid noise.
            return;
        }

        String entidadeId = extractEntidadeId(path);
        String usuario = (String) request.getAttribute(ATTR_USER);
        String role = (String) request.getAttribute(ATTR_ROLE);

        String detalhes = String.format("%s %s (HTTP %d)", method, path, status);

        try {
            auditLogService.registrar(usuario, role, acao, entidade, entidadeId, detalhes);
        } catch (Exception e) {
            // Auditing must never break the user's request flow.
            log.warn("Failed to write audit entry for {} {}: {}", method, path, e.getMessage());
        }
    }

    /**
     * Resolves the username from the security context.
     * Falls back to {@code "anonymous"} when no authenticated user is present.
     */
    private String extractUsuario(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return "anonymous";
        }
        Object principal = authentication.getPrincipal();
        if (principal == null) {
            return "anonymous";
        }
        String name = authentication.getName();
        return (name != null && !name.isBlank()) ? name : principal.toString();
    }

    /**
     * Resolves the single role of the authenticated user.
     * Returns the first authority (stripped of the {@code ROLE_} prefix) or
     * {@code null} when none is available.
     */
    @SuppressWarnings("null")
    private String extractRole(Authentication authentication) {
        if (authentication == null) {
            return null;
        }
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(a -> a.startsWith("ROLE_") ? a.substring(5) : a)
                .findFirst()
                .orElse(null);
    }

    /**
     * Maps an HTTP method to the corresponding auditable action.
     *
     * @param method HTTP method (POST, PUT, PATCH, DELETE, ...)
     * @return the matching {@link AcaoAudit} or {@code null} if not auditable
     */
    private AcaoAudit mapMethodToAcao(String method) {
        return switch (method.toUpperCase()) {
            case "POST"   -> AcaoAudit.CREATE;
            case "PUT", "PATCH" -> AcaoAudit.UPDATE;
            case "DELETE" -> AcaoAudit.DELETE;
            default -> null;
        };
    }

    /**
     * Extracts the auditable entity type from the request path.
     *
     * <p>Expects paths of the form {@code /api/<resource>[/<id>...]}. The
     * resource segment is looked up in {@link #PATH_TO_ENTIDADE}.</p>
     *
     * @param path the request URI
     * @return the matching {@link EntidadeAudit} or {@code null} if unknown
     */
    private EntidadeAudit extractEntidade(String path) {
        if (path == null) {
            return null;
        }
        // Normalise: trim leading slash and split on '/'.
        String trimmed = path.startsWith("/") ? path.substring(1) : path;
        String[] segments = trimmed.split("/");
        // segments[0] == "api", segments[1] == resource segment.
        if (segments.length < 2) {
            return null;
        }
        String resource = segments[1].toLowerCase();
        return PATH_TO_ENTIDADE.get(resource);
    }

    /**
     * Extracts the affected entity id from the request path, if present.
     *
     * <p>For a path like {@code /api/veiculos/42} the returned id is
     * {@code "42"}; for a collection path like {@code /api/veiculos} the
     * returned id is {@code null}.</p>
     *
     * @param path the request URI
     * @return the entity id or {@code null}
     */
    private String extractEntidadeId(String path) {
        if (path == null) {
            return null;
        }
        String trimmed = path.startsWith("/") ? path.substring(1) : path;
        String[] segments = trimmed.split("/");
        // segments[0] == "api", segments[1] == resource, segments[2] == id (if present).
        if (segments.length >= 3 && !segments[2].isBlank()) {
            return segments[2];
        }
        return null;
    }
}
