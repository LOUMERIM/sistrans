package com.loumerim.demo.config;

import com.loumerim.demo.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * SEC-02: define a senha do administrador local a partir de uma variável de
 * ambiente na subida, para que a senha REAL de produção não fique como o hash
 * versionado no seed (V1).
 *
 * - Se {@code APP_INITIAL_ADMIN_PASSWORD} NÃO estiver definida, nada muda (em
 *   dev vale o seed padrão godmin/godsecret).
 * - Se estiver definida, a senha do usuário {@code app.admin.login} (padrão
 *   "godmin") passa a ser o hash BCrypt desse valor — idempotente (só grava se
 *   for diferente da atual).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminPasswordInitializer implements ApplicationRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.login:godmin}")
    private String adminLogin;

    @Value("${app.admin.initial-password:}")
    private String senhaInicial;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (senhaInicial == null || senhaInicial.isBlank()) {
            return; // não configurado: mantém o seed (uso em desenvolvimento)
        }
        usuarioRepository.findByLogin(adminLogin).ifPresent(usuario -> {
            if (!passwordEncoder.matches(senhaInicial, usuario.getSenha())) {
                usuario.setSenha(passwordEncoder.encode(senhaInicial));
                usuarioRepository.save(usuario);
                log.info("Senha do administrador '{}' definida a partir de APP_INITIAL_ADMIN_PASSWORD.", adminLogin);
            }
        });
    }
}
