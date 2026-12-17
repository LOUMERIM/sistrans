package com.loumerim.demo.security;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * SEC-10: lista de revogação de tokens (logout server-side).
 *
 * Mantém em memória os "jti" de tokens revogados até a data de expiração deles.
 * Ao dar logout, o jti do token entra aqui e o JwtAuthenticationFilter passa a
 * recusá-lo antes do fim natural do prazo.
 *
 * Limitação conhecida (documentada): por ser em memória, a lista é perdida em
 * reinício do backend. Para revogação durável/multi-instância, migrar para um
 * store compartilhado (ex.: Redis).
 */
@Component
public class TokenDenylist {

    /** jti -> instante de expiração (epoch ms). */
    private final Map<String, Long> revogados = new ConcurrentHashMap<>();

    public void revogar(String jti, long expiraEpochMs) {
        if (jti != null && !jti.isBlank()) {
            revogados.put(jti, expiraEpochMs);
        }
    }

    public boolean estaRevogado(String jti) {
        return jti != null && revogados.containsKey(jti);
    }

    /** Remove periodicamente os jti que já teriam expirado de qualquer forma. */
    @Scheduled(fixedRate = 3_600_000L) // 1h
    public void limparExpirados() {
        long agora = System.currentTimeMillis();
        revogados.entrySet().removeIf(e -> e.getValue() < agora);
    }
}
