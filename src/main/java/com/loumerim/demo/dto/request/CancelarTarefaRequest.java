package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CancelarTarefaRequest(

        @NotBlank(message = "Motivo do cancelamento é obrigatório")
        String motivo

) {}
