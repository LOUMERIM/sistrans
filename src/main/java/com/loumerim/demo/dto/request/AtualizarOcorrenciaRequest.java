package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.Size;

public record AtualizarOcorrenciaRequest(
    String status,
    @Size(max = 2000) String comentarioAdmin
) {}
