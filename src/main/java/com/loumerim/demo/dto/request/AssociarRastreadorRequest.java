package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corpo do PUT que associa o device de rastreamento (Traccar) a um motorista. */
public record AssociarRastreadorRequest(

        @NotBlank(message = "O identificador do rastreador (uniqueId) é obrigatório")
        @Size(max = 64, message = "uniqueId deve ter no máximo 64 caracteres")
        String uniqueId

) {}
