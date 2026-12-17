package com.loumerim.demo.repository;

import com.loumerim.demo.model.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Spring Data JPA repository for {@link AuditLog}.
 *
 * <p>All queries are read-only listings ordered by the most recent first,
 * which is the natural way audit data is consumed by the UI.</p>
 */
@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    /** Returns every audit entry, newest first. */
    List<AuditLog> findAllByOrderByCreatedAtDesc();

    /** Returns every audit entry for the given entity type, newest first. */
    List<AuditLog> findByEntidadeOrderByCreatedAtDesc(String entidade);

    /** Returns every audit entry performed by the given user, newest first. */
    List<AuditLog> findByUsuarioOrderByCreatedAtDesc(String usuario);

    /** Returns every audit entry matching the given action, newest first. */
    List<AuditLog> findByAcaoOrderByCreatedAtDesc(String acao);
}
