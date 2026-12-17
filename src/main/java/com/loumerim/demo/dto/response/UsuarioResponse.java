package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.Usuario;
import com.loumerim.demo.model.enums.RoleUsuario;
import java.time.LocalDateTime;

public record UsuarioResponse(
    Long id,
    String login,
    String nome,
    RoleUsuario role,
    Boolean ativo,
    Boolean podeSolicitarViagem,
    /** true = conta "espelho" do Active Directory (auto-cadastrada no 1º login, sem senha local). */
    Boolean contaAd,
    LocalDateTime createdAt
) {
    public static UsuarioResponse fromEntity(Usuario usuario) {
        return new UsuarioResponse(
            usuario.getId(),
            usuario.getLogin(),
            usuario.getNome(),
            usuario.getRole(),
            usuario.isAtivo(),
            usuario.isPodeSolicitarViagem(),
            usuario.getSenha() == null,
            usuario.getCreatedAt()
        );
    }
}
