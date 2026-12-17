package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corpo do POST /api/chat/tarefas/{tarefaId}/mensagens. */
public record MensagemChatRequest(

    @NotBlank(message = "A mensagem não pode ficar em branco")
    @Size(max = 2000, message = "A mensagem deve ter no máximo 2000 caracteres")
    String conteudo
) {}
