package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.AuditLog;

import java.time.LocalDateTime;

/**
 * Immutable, API-facing view of an {@link AuditLog} entry.
 *
 * <p>Exposed as a Java {@code record} so it is naturally serialisable by
 * Jackson and free of any JPA / Hibernate plumbing.</p>
 *
 * @param id          primary key of the entry
 * @param usuario     login or documento de cadastro of whoever did the action
 * @param role        role of the user
 * @param acao        action performed (CREATE, UPDATE, ...)
 * @param entidade    affected entity type (VEICULO, MOTORISTA, ...)
 * @param entidadeId  identifier of the affected entity (may be {@code null})
 * @param detalhes    JSON payload or human-readable description
 * @param ip          IP address of the requester
 * @param createdAt   when the entry was written
 */
public record AuditLogResponse(
        Long id,
        String usuario,
        String role,
        String acao,
        String entidade,
        String entidadeId,
        String detalhes,
        String ip,
        LocalDateTime createdAt
) {

    /**
     * Maps a persisted {@link AuditLog} into its DTO representation.
     *
     * @param a the entity to convert (must not be {@code null})
     * @return the corresponding response DTO
     */
    public static AuditLogResponse from(AuditLog a) {
        return new AuditLogResponse(
                a.getId(),
                a.getUsuario(),
                a.getRole(),
                a.getAcao(),
                a.getEntidade(),
                a.getEntidadeId(),
                a.getDetalhes(),
                a.getIp(),
                a.getCreatedAt()
        );
    }
}
