package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;

public record MotoristaLoginRequest(

    @NotBlank(message = "E-mail é obrigatório")
    String email,

    String senha

) {}
