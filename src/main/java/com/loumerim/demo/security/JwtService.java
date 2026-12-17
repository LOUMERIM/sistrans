package com.loumerim.demo.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

/**
 * Geração e validação dos tokens JWT usados por todos os perfis após o login.
 *
 * SEC-01: o segredo NÃO tem valor padrão versionado. Deve vir de JWT_SECRET
 * (>= 32 bytes). Se estiver vazio, uma chave EFÊMERA aleatória é usada em dev
 * (tokens não sobrevivem a restart) e um aviso é logado. O placeholder antigo
 * é explicitamente rejeitado, para ninguém subir com ele.
 *
 * SEC-10: cada token recebe um identificador único (jti), usado pela lista de
 * revogação (logout) — ver TokenDenylist / JwtAuthenticationFilter.
 */
@Slf4j
@Service
public class JwtService {

    /** Prefixo do placeholder inseguro que veio no repositório — nunca aceitar. */
    private static final String PLACEHOLDER_INSEGURO = "troque-esta-chave";
    private static final int MIN_BYTES = 32; // 256 bits para HMAC-SHA256

    private final SecretKey chave;
    private final long expiracaoMs;

    public JwtService(
            @Value("${app.jwt.secret:}") String segredo,
            @Value("${app.jwt.expiration-ms}") long expiracaoMs) {
        this.expiracaoMs = expiracaoMs;
        this.chave = resolverChave(segredo);
    }

    private SecretKey resolverChave(String segredo) {
        if (segredo == null || segredo.isBlank()) {
            log.warn("JWT_SECRET não definido — usando chave EFÊMERA aleatória. Os tokens NÃO "
                    + "sobrevivem a reinício e não devem ser usados em produção. Defina JWT_SECRET.");
            return Keys.secretKeyFor(SignatureAlgorithm.HS256);
        }
        if (segredo.contains(PLACEHOLDER_INSEGURO)) {
            throw new IllegalStateException(
                    "app.jwt.secret está com o placeholder inseguro. Defina JWT_SECRET com um valor "
                    + "forte e aleatório (ex.: 'openssl rand -base64 48').");
        }
        byte[] bytes = segredo.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_BYTES) {
            throw new IllegalStateException(
                    "app.jwt.secret muito curto (" + bytes.length + " bytes). Use >= " + MIN_BYTES + " bytes.");
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    /** Gera um token com identificador do usuário (login/CPF), sua role e um jti único. */
    public String gerarToken(String subject, String role) {
        Date agora = new Date();
        Date expiracao = new Date(agora.getTime() + expiracaoMs);

        return Jwts.builder()
                .setId(UUID.randomUUID().toString())
                .setSubject(subject)
                .claim("role", role)
                .setIssuedAt(agora)
                .setExpiration(expiracao)
                .signWith(chave)
                .compact();
    }

    /** Extrai as claims do token, lançando JwtException se ele for inválido ou expirado. */
    public Claims validarEExtrairClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(chave)
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    public boolean isTokenValido(String token) {
        try {
            validarEExtrairClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
