package com.loumerim.demo.controller;

import com.loumerim.demo.dto.response.AuditLogResponse;
import com.loumerim.demo.model.AuditLog;
import com.loumerim.demo.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST endpoints exposing the audit trail.
 *
 * <p>Access is restricted to {@code SUPER_ADMIN} users: the audit log may
 * contain sensitive information (usernames, IPs, change payloads) and must
 * not be exposed to other roles.</p>
 *
 * <p>Query parameters are mutually exclusive — when more than one is provided
 * the {@code entidade} filter takes precedence, then {@code usuario}, then
 * {@code acao}. When none is provided the full trail is returned.</p>
 */
@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AuditLogController {

    private final AuditLogService auditLogService;

    /**
     * Lists audit entries, optionally filtered by entity, user or action.
     *
     * @param entidade optional entity type filter (e.g. {@code VEICULO})
     * @param usuario  optional user filter (login or documento de cadastro)
     * @param acao     optional action filter (e.g. {@code CREATE})
     * @return matching audit entries, newest first, as DTOs
     */
    @GetMapping
    public ResponseEntity<List<AuditLogResponse>> listar(
            @RequestParam(required = false) String entidade,
            @RequestParam(required = false) String usuario,
            @RequestParam(required = false) String acao) {

        List<AuditLog> entries;

        if (entidade != null && !entidade.isBlank()) {
            entries = auditLogService.listarPorEntidade(entidade);
        } else if (usuario != null && !usuario.isBlank()) {
            entries = auditLogService.listarPorUsuario(usuario);
        } else if (acao != null && !acao.isBlank()) {
            entries = auditLogService.listarPorAcao(acao);
        } else {
            entries = auditLogService.listarTodos();
        }

        List<AuditLogResponse> body = entries.stream()
                .map(AuditLogResponse::from)
                .toList();

        return ResponseEntity.ok(body);
    }
}
