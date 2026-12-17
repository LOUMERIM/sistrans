package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;

public record AdminLoginRequest(

        @NotBlank(message = "Usuário é obrigatório")
        String login,

        @NotBlank(message = "Senha é obrigatória")
        String senha

) {
}
