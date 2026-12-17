package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.AdminLoginRequest;
import com.loumerim.demo.dto.response.LoginResponse;
import com.loumerim.demo.exception.CredenciaisInvalidasException;
import com.loumerim.demo.model.Usuario;
import com.loumerim.demo.model.enums.RoleUsuario;
import com.loumerim.demo.repository.UsuarioRepository;
import com.loumerim.demo.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationProvider adAuthenticationProvider;
    private final JwtService jwtService;

    public LoginResponse autenticar(AdminLoginRequest request) {
        // Aceita "usuario" OU "usuario@exemplo.com.br"
        String entrada = request.login() == null ? "" : request.login().trim();
        String username = entrada.contains("@") ? entrada.substring(0, entrada.indexOf('@')) : entrada;
        log.debug("Tentativa de login (admin/AD): usuario='{}'", username);

        // 1) Tenta na tabela local primeiro (admins, solicitantes, godmin)
        var usuarioLocalOpt = usuarioRepository.findByLogin(username);

        if (usuarioLocalOpt.isPresent()) {
            var usuario = usuarioLocalOpt.get();
            log.debug("Usuário encontrado na tabela local: login='{}', role={}, ativo={}",
                     usuario.getLogin(), usuario.getRole(), usuario.isAtivo());

            if (!usuario.isAtivo()) {
                log.warn("Usuário '{}' está desativado.", usuario.getLogin());
                throw new CredenciaisInvalidasException("Esta conta está desativada. Fale com o desenvolvedor.");
            }

            // senha != null → conta 100% local, com senha própria (SUPER_ADMIN cadastrou na mão).
            // senha == null → "espelho" de um usuário do AD, criado automaticamente num login
            // anterior (ver autenticarViaActiveDirectory) só pra guardar a role dele — quem
            // autentica de fato continua sendo o Active Directory, nunca uma senha local.
            if (usuario.getSenha() != null) {
                return autenticarLocal(usuario, request.senha());
            }
            return autenticarViaActiveDirectory(username, request.senha(), usuario);
        }

        // 2) Não existe na tabela local — primeiro login desse usuário por aqui, via AD.
        log.debug("Usuário '{}' não encontrado na tabela local — tentando Active Directory...", username);
        return autenticarViaActiveDirectory(username, request.senha(), null);
    }

    private LoginResponse autenticarLocal(Usuario usuario, String senhaInformada) {
        log.debug("Validando senha para usuário '{}' (hash armazenado: {} chars)",
                 usuario.getLogin(), usuario.getSenha() != null ? usuario.getSenha().length() : 0);

        boolean senhaCorreta = passwordEncoder.matches(senhaInformada, usuario.getSenha());
        log.debug("Resultado da validação de senha para '{}': {}", usuario.getLogin(), senhaCorreta);

        if (!senhaCorreta) {
            log.warn("Senha incorreta para usuário '{}'", usuario.getLogin());
            throw new CredenciaisInvalidasException();
        }

        String token = jwtService.gerarToken(usuario.getLogin(), usuario.getRole().name());
        log.debug("Login bem-sucedido: '{}' com role {}", usuario.getLogin(), usuario.getRole());
        return new LoginResponse(
            token,
            usuario.getRole().name(),
            usuario.getNome(),
            usuario.getLogin(),
            false,
            usuario.isPodeSolicitarViagem()
        );
    }

    private LoginResponse autenticarViaActiveDirectory(String username, String senha, Usuario usuarioExistente) {
        try {
            // O ActiveDirectoryLdapAuthenticationProvider forma o UPN
            // (username@AD_DOMAIN) automaticamente no bind.
            var credenciais = new UsernamePasswordAuthenticationToken(username, senha);
            var resultado = adAuthenticationProvider.authenticate(credenciais);

            Usuario usuario = usuarioExistente;
            if (usuario == null) {
                usuario = Usuario.builder()
                        .login(username)
                        .senha(null)
                        .nome(resultado.getName())
                        .role(RoleUsuario.SOLICITANTE)
                        .ativo(true)
                        .build();
                usuario = usuarioRepository.save(usuario);
                log.info("Usuário do AD '{}' auto-cadastrado (primeiro login) com role SOLICITANTE.", username);
            }

            String token = jwtService.gerarToken(username, usuario.getRole().name());
            log.debug("Login AD bem-sucedido: '{}' (role {})", username, usuario.getRole());
            return new LoginResponse(token, usuario.getRole().name(), usuario.getNome(), username, false,
                    usuario.isPodeSolicitarViagem());
        } catch (AuthenticationException e) {
            log.warn("Falha na autenticação AD para '{}': {}", username, e.getMessage());
            throw new CredenciaisInvalidasException();
        }
    }
}
