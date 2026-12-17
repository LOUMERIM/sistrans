package com.loumerim.demo.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record ErrorResponse(
        int status,
        String mensagem,
        LocalDateTime timestamp,
        List<String> erros
) {
    // Erro simples (404, 409, 500)
    public ErrorResponse(int status, String mensagem) {
        this(status, mensagem, LocalDateTime.now(), List.of());
    }

    // Erro de validação com lista de campos inválidos
    public ErrorResponse(int status, String mensagem, List<String> erros) {
        this(status, mensagem, LocalDateTime.now(), erros);
    }
}
