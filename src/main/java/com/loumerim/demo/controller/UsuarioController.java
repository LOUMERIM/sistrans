package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AtualizarUsuarioRequest;
import com.loumerim.demo.dto.request.CriarUsuarioRequest;
import com.loumerim.demo.dto.request.RedefinirSenhaUsuarioRequest;
import com.loumerim.demo.dto.response.UsuarioResponse;
import com.loumerim.demo.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Gestão dos usuários (locais + "espelhos" do AD — ver AdminAuthService).
 *
 * Listar/ver/editar role: SUPER_ADMIN e ADMIN. Criar conta local, redefinir
 * senha, ativar/desativar/excluir: só SUPER_ADMIN (o "Dev") — permanece
 * restrito porque mexe em contas 100% locais e credenciais, não só em role.
 * A restrição fina de "ADMIN não pode conceder nem editar SUPER_ADMIN" é
 * aplicada dentro de UsuarioService.atualizar.
 */
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final UsuarioService service;

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @GetMapping
    public ResponseEntity<List<UsuarioResponse>> listar() {
        var lista = service.listarTodos().stream().map(UsuarioResponse::fromEntity).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(UsuarioResponse.fromEntity(service.buscarPorId(id)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<UsuarioResponse> criar(@Valid @RequestBody CriarUsuarioRequest request) {
        var salvo = service.criar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(UsuarioResponse.fromEntity(salvo));
    }

    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<UsuarioResponse> atualizar(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody AtualizarUsuarioRequest request) {
        boolean callerIsSuperAdmin = ehSuperAdmin(authentication);
        return ResponseEntity.ok(UsuarioResponse.fromEntity(service.atualizar(id, request, callerIsSuperAdmin)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PatchMapping("/{id}/senha")
    public ResponseEntity<Void> redefinirSenha(
            @PathVariable Long id,
            @Valid @RequestBody RedefinirSenhaUsuarioRequest request) {
        service.redefinirSenha(id, request.senha());
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PatchMapping("/{id}/ativar")
    public ResponseEntity<UsuarioResponse> ativar(@PathVariable Long id) {
        return ResponseEntity.ok(UsuarioResponse.fromEntity(service.alternarAtivo(id, true)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PatchMapping("/{id}/desativar")
    public ResponseEntity<UsuarioResponse> desativar(@PathVariable Long id) {
        return ResponseEntity.ok(UsuarioResponse.fromEntity(service.alternarAtivo(id, false)));
    }

    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }

    private boolean ehSuperAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_SUPER_ADMIN".equals(a.getAuthority()));
    }
}
