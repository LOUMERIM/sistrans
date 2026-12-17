package com.loumerim.demo.model;

import jakarta.persistence.*;
import lombok.*;

import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * JPA entity that records every auditable action performed in the system
 * (creates, updates, deletes, login attempts, etc.).
 *
 * <p>Each row is immutable: there is no {@code updated_at} column because
 * audit logs must never be modified after being written.</p>
 */
@Entity
@Table(name = "audit_log", indexes = {
        @Index(name = "idx_audit_log_usuario",   columnList = "usuario"),
        @Index(name = "idx_audit_log_entidade",  columnList = "entidade"),
        @Index(name = "idx_audit_log_acao",      columnList = "acao"),
        @Index(name = "idx_audit_log_created_at", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Login or documento de cadastro of whoever performed the action. */
    @Column(nullable = false, length = 100)
    private String usuario;

    /** Role of the user (e.g. SUPER_ADMIN, ADMIN, MOTORISTA). */
    @Column(length = 20)
    private String role;

    /** Action performed — see {@link com.loumerim.demo.model.enums.AcaoAudit}. */
    @Column(nullable = false, length = 50)
    private String acao;

    /** Affected entity type — see {@link com.loumerim.demo.model.enums.EntidadeAudit}. */
    @Column(nullable = false, length = 50)
    private String entidade;

    /** Identifier of the affected entity (nullable for actions like LOGIN). */
    @Column(name = "entidade_id", length = 50)
    private String entidadeId;

    /** JSON payload or human-readable description of what changed. */
    @Column(columnDefinition = "TEXT")
    private String detalhes;

    /** IP address of the requester (supports IPv6 hence length 45). */
    @Column(length = 45)
    private String ip;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
