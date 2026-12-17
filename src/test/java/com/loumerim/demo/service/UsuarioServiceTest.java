package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.CriarUsuarioRequest;
import com.loumerim.demo.model.Usuario;
import com.loumerim.demo.model.enums.RoleUsuario;
import com.loumerim.demo.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class UsuarioServiceTest {

    @Test
    void criarDeveHabilitarSolicitacaoParaUsuariosComRoleSolicitante() {
        UsuarioRepository repository = mock(UsuarioRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);

        when(repository.existsByLogin("joao.silva")).thenReturn(false);
        when(passwordEncoder.encode("123456")).thenReturn("hash-abc");
        when(repository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UsuarioService service = new UsuarioService(repository, passwordEncoder);

        Usuario criado = service.criar(new CriarUsuarioRequest(
                "joao.silva",
                "123456",
                "João Silva",
                RoleUsuario.SOLICITANTE
        ));

        assertTrue(criado.isPodeSolicitarViagem());
    }
}
