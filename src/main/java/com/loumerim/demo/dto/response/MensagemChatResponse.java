package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.MensagemChat;
import com.loumerim.demo.model.enums.RemetenteChat;

import java.time.LocalDateTime;

public record MensagemChatResponse(
    Long id,
    Long tarefaId,
    RemetenteChat remetenteTipo,
    String remetenteNome,
    String conteudo,
    boolean lida,
    boolean redigida,
    LocalDateTime createdAt
) {
    public static MensagemChatResponse from(MensagemChat m) {
        return new MensagemChatResponse(
            m.getId(),
            m.getTarefa() != null ? m.getTarefa().getId() : null,
            m.getRemetenteTipo(),
            m.getRemetenteNome(),
            m.getConteudo(),
            m.isLida(),
            m.isRedigida(),
            m.getCreatedAt()
        );
    }
}