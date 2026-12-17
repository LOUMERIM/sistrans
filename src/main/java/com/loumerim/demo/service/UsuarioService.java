package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.AtualizarUsuarioRequest;
import com.loumerim.demo.dto.request.CriarUsuarioRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Usuario;
import com.loumerim.demo.model.enums.RoleUsuario;
import com.loumerim.demo.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Gestão dos usuários locais (tabela "usuarios") — admins, solicitantes, e usuários comuns.
 * O usuário "godmin" (desenvolvedor) não pode ser desativado nem excluído por essa interface,
 * pra evitar um lockout acidental do único super admin garantido do sistema.
 */
@Service
@RequiredArgsConstructor
public class UsuarioService {

    private static final String LOGIN_PROTEGIDO = "godmin";

    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;

    public List<Usuario> listarTodos() {
        return repository.findAll();
    }

    public Usuario buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário", id));
    }

    @Transactional
    public Usuario criar(CriarUsuarioRequest request) {
        if (repository.existsByLogin(request.login())) {
            throw new IllegalArgumentException("Já existe um usuário com o login: " + request.login());
        }

        var usuario = Usuario.builder()
                .login(request.login())
                .senha(passwordEncoder.encode(request.senha()))
                .nome(request.nome())
                .role(request.role())
                .ativo(true)
                .build();
        return repository.save(usuario);
    }

    /**
     * @param callerIsSuperAdmin false quando quem está editando é um ADMIN comum
     *   (não SUPER_ADMIN) — nesse caso não pode promover ninguém a SUPER_ADMIN,
     *   nem mexer em quem já é SUPER_ADMIN (ex.: rebaixar o dev sem querer).
     */
    @Transactional
    public Usuario atualizar(Long id, AtualizarUsuarioRequest request, boolean callerIsSuperAdmin) {
        Usuario usuario = buscarPorId(id);

        if (!callerIsSuperAdmin) {
            if (usuario.getRole() == RoleUsuario.SUPER_ADMIN) {
                throw new IllegalStateException("Você não tem permissão para editar um Super Admin.");
            }
            if (request.role() == RoleUsuario.SUPER_ADMIN) {
                throw new IllegalStateException("Só o Super Admin pode conceder a permissão de Super Admin.");
            }
        }

        usuario.setNome(request.nome());
        usuario.setRole(request.role());
        return repository.save(usuario);
    }

    @Transactional
    public Usuario redefinirSenha(Long id, String novaSenhaPlana) {
        Usuario usuario = buscarPorId(id);
        // senha == null é uma conta "espelho" do Active Directory (ver AdminAuthService) —
        // ela nunca autentica com senha local. Definir uma aqui desviaria o próximo login
        // dela pro caminho de senha local em vez de AD, travando o usuário fora do sistema
        // (ele continuaria digitando a senha do AD, que deixaria de valer).
        if (usuario.getSenha() == null) {
            throw new IllegalStateException(
                "Este usuário autentica pelo Active Directory — não é possível definir uma senha local para ele.");
        }
        usuario.setSenha(passwordEncoder.encode(novaSenhaPlana));
        return repository.save(usuario);
    }

    @Transactional
    public Usuario alternarAtivo(Long id, boolean ativo) {
        Usuario usuario = buscarPorId(id);
        if (LOGIN_PROTEGIDO.equals(usuario.getLogin()) && !ativo) {
            throw new IllegalStateException("O usuário 'godmin' não pode ser desativado.");
        }
        usuario.setAtivo(ativo);
        return repository.save(usuario);
    }

    @Transactional
    public void deletar(Long id) {
        Usuario usuario = buscarPorId(id);
        if (LOGIN_PROTEGIDO.equals(usuario.getLogin())) {
            throw new IllegalStateException("O usuário 'godmin' não pode ser excluído.");
        }
        repository.delete(usuario);
    }
}
