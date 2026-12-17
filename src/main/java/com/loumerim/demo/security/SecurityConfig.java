package com.loumerim.demo.security;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Configuração central de segurança:
 * - API stateless (sem sessão/cookie), autenticação via JWT no header Authorization.
 * - /api/auth/** é público (é ali que o login acontece).
 * - Todo o resto de /api/** exige um token válido.
 * - Restrições mais finas por role usam @PreAuthorize nos controllers (@EnableMethodSecurity).
 *
 * O CORS que antes vivia em corsconfig.java foi centralizado aqui, porque o filtro
 * de segurança intercepta a requisição (inclusive o preflight OPTIONS) antes do
 * WebMvcConfigurer — então o CORS precisa ser resolvido neste nível.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    /**
     * Origens permitidas pelo CORS (lista separada por vírgula), configurável por
     * ambiente. O default cobre o Angular em dev (4200) e o front servido por nginx
     * (8080 no compose, 80 em produção). Em produção, aponte para o domínio real via
     * a variável APP_CORS_ALLOWED_ORIGINS.
     */
    @Value("${app.cors.allowed-origins:http://localhost:4200,http://localhost:8080,http://localhost:80,http://localhost}")
    private String allowedOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable()) // API stateless com JWT — não usa cookie de sessão
                // SEC-09: cabeçalhos de segurança (HSTS só vale sob HTTPS).
                .headers(headers -> headers
                        .httpStrictTransportSecurity(hsts -> hsts
                                .includeSubDomains(true)
                                .maxAgeInSeconds(31_536_000)) // 1 ano
                        .frameOptions(frame -> frame.deny())
                        .contentTypeOptions(cto -> {})
                        .referrerPolicy(rp -> rp.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN)))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // BUG-01: sem token / token inválido/expirado → 401 (não autenticado),
                // para o front distinguir de 403 (autenticado, mas sem permissão) e
                // disparar o fluxo de "sessão expirada → login".
                .exceptionHandling(ex -> ex
                        // Sem token / token inválido/expirado → 401 (não autenticado):
                        // o front distingue de 403 e dispara "sessão expirada → login".
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(401);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write(
                                    "{\"status\":401,\"mensagem\":\"Não autenticado. Faça login novamente.\"}");
                        })
                        // Autenticado, mas sem a role necessária → 403 (com corpo JSON,
                        // em vez do 403 vazio padrão do Spring).
                        .accessDeniedHandler((request, response, deniedException) -> {
                            response.setStatus(403);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write(
                                    "{\"status\":403,\"mensagem\":\"Você não tem permissão para esta ação.\"}");
                        }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers("/api/externo/auth/**").permitAll()
                        // Documentação da API (Swagger UI + OpenAPI JSON) — pública.
                        .requestMatchers(
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html")
                        .permitAll()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        var config = new CorsConfiguration();
        // setAllowedOriginPatterns (em vez de setAllowedOrigins) aceita origens
        // exatas E padrões com curinga (ex.: "http://192.168.0.10:*" ou
        // "http://192.168.*.*:8080") — necessário para testar pelo navegador do
        // celular na LAN sem listar cada IP, e compatível com allowCredentials=true.
        config.setAllowedOriginPatterns(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(o -> !o.isEmpty())
                .toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        // SEC-14: headers explícitos em vez de "*" (mais restrito).
        config.setAllowedHeaders(List.of(
                "Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}
