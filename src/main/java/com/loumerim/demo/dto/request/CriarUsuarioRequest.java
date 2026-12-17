package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.enums.RoleUsuario;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CriarUsuarioRequest(

    @NotBlank(message = "Login é obrigatório")
    @Pattern(regexp = "^[a-zA-Z0-9._-]{3,60}$",
            message = "Login deve ter de 3 a 60 caracteres e pode conter letras, números, '.', '-' ou '_')")
    String login,

    @NotBlank(message = "Senha é obrigatória")
    @Size(min = 8, message = "Senha deve ter no mínimo 8 caracteres")
    String senha,

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 150, message = "Nome deve ter no máximo 150 caracteres")
    String nome,

    @NotNull(message = "Role é obrigatória")
    RoleUsuario role

) {}
