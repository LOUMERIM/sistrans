package com.loumerim.demo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * SEC-03: limita a taxa de tentativas de login por IP, para dificultar ataques
 * de força bruta contra o /api/auth/login. Janela fixa em memória.
 *
 * Limitação: por ser em memória e por IP, não cobre cenários multi-instância
 * (usar Redis) nem rotação de IPs; é uma primeira barreira, complementar a
 * senha forte e ao monitoramento.
 */
@Component
public class LoginRateLimitFilter extends OncePerRequestFilter {

    private static final String CAMINHO_LOGIN = "/api/auth/login";
    private static final int MAX_TENTATIVAS = 8;      // por janela
    private static final long JANELA_MS = 60_000L;    // 1 minuto

    private final Map<String, Janela> porIp = new ConcurrentHashMap<>();

    private static final class Janela {
        long inicio;
        int contador;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        if ("POST".equalsIgnoreCase(request.getMethod())
                && CAMINHO_LOGIN.equals(request.getRequestURI())
                && excedeuLimite(ipCliente(request))) {

            response.setStatus(429); // Too Many Requests
            response.setContentType("application/json;charset=UTF-8");
            response.setHeader("Retry-After", "60");
            response.getWriter().write(
                    "{\"status\":429,\"message\":\"Muitas tentativas de login. Aguarde um instante e tente novamente.\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private boolean excedeuLimite(String ip) {
        long agora = System.currentTimeMillis();
        Janela janela = porIp.computeIfAbsent(ip, k -> new Janela());
        synchronized (janela) {
            if (agora - janela.inicio > JANELA_MS) {
                janela.inicio = agora;
                janela.contador = 0;
            }
            janela.contador++;
            return janela.contador > MAX_TENTATIVAS;
        }
    }

    private String ipCliente(HttpServletRequest request) {
        String fwd = request.getHeader("X-Forwarded-For");
        if (fwd != null && !fwd.isBlank()) {
            return fwd.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    /** Limpa periodicamente janelas antigas para não acumular IPs indefinidamente. */
    @Scheduled(fixedRate = 600_000L) // 10 min
    public void limpar() {
        long agora = System.currentTimeMillis();
        porIp.entrySet().removeIf(e -> agora - e.getValue().inicio > JANELA_MS * 5);
    }
}
