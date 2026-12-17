package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.MensagemChat;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.RemetenteChat;
import com.loumerim.demo.model.enums.StatusTarefa;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Uma linha da lista de conversas: a viagem, com quem se fala e a prévia
 * da última mensagem trocada.
 */
public record ConversaChatResponse(
    Long tarefaId,
    Long motoristaId,
    String motoristaNome,
    String motoristaTelefone,
    String placaVeiculo,
    String descricaoOrigem,
    String descricaoDestino,
    StatusTarefa statusTarefa,
    LocalDate dataAgendada,
    String ultimaMensagem,
    RemetenteChat ultimoRemetente,
    LocalDateTime ultimaMensagemEm,
    long naoLidas
) {
    /**
     * Linha da listagem: sem telefone. O contato só vai no detalhe da conversa
     * aberta.
     */
    public static ConversaChatResponse from(TarefaTransporte t, MensagemChat ultima, long naoLidas) {
        return montar(t, ultima, naoLidas, false);
    }

    /** Detalhe da conversa aberta: inclui o telefone, que o admin usa para ligar. */
    public static ConversaChatResponse comContato(TarefaTransporte t, MensagemChat ultima, long naoLidas) {
        return montar(t, ultima, naoLidas, true);
    }

    private static ConversaChatResponse montar(TarefaTransporte t, MensagemChat ultima,
                                               long naoLidas, boolean incluirTelefone) {
        return new ConversaChatResponse(
            t.getId(),
            t.getMotorista() != null ? t.getMotorista().getId() : null,
            t.getMotorista() != null ? t.getMotorista().getNome() : null,
            incluirTelefone && t.getMotorista() != null ? t.getMotorista().getTelefone() : null,
            t.getVeiculo() != null ? t.getVeiculo().getPlaca() : null,
            t.getDescricaoOrigem(),
            t.getDescricaoDestino(),
            t.getStatusTarefa(),
            t.getDataAgendada(),
            ultima != null ? ultima.getConteudo() : null,
            ultima != null ? ultima.getRemetenteTipo() : null,
            ultima != null ? ultima.getCreatedAt() : null,
            naoLidas
        );
    }
}