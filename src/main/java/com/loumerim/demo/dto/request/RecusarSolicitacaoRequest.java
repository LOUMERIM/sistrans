package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.Size;

// Corpo do PATCH /api/solicitacoes/{id}/recusar. O comentário é opcional mas fortemente recomendado — quem solicitou vai ler.

public record RecusarSolicitacaoRequest(

    @Size(max = 1000, message = "Comentário deve ter no máximo 1000 caracteres")
    String comentario
) {}
