package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.TipoUso;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TarefaRequest(

    @NotNull(message = "Tipo de uso é obrigatório (CARGA, PASSAGEIRO ou MISTO)")
    TipoUso tipoUso,

    @NotBlank(message = "Origem é obrigatória")
    @Size(max = 255, message = "Origem deve ter no máximo 255 caracteres")
    String descricaoOrigem,

    @NotBlank(message = "Destino é obrigatório")
    @Size(max = 255, message = "Destino deve ter no máximo 255 caracteres")
    String descricaoDestino,

    @Positive(message = "KM esperada deve ser maior que zero")
    BigDecimal kmEsperada,

    String observacoes,

    /** ID do motorista que o admin selecionou. Opcional. */
    Long motoristaId,

    /** ID do veículo que o admin selecionou. Opcional. */
    Long veiculoId,

    /** Data para a qual a tarefa foi agendada.
     *  Se for hoje (ou null), a tarefa nasce EM_ANDAMENTO (imediata).
     *  Se for futura, nasce AGENDADA. */
    LocalDate dataAgendada,

    /** Preenchido quando a tarefa nasce a partir de uma solicitação de viagem aceita.
     *  Sem isso, uma edição futura da solicitação não consegue achar a tarefa pra atualizar. */
    Long solicitacaoId

) {
    public TarefaTransporte toEntity() {
        return TarefaTransporte.builder()
                .tipoUso(tipoUso)
                .descricaoOrigem(descricaoOrigem)
                .descricaoDestino(descricaoDestino)
                .kmEsperada(kmEsperada)
                .observacoes(observacoes)
                .dataAgendada(dataAgendada)
                .build();
    }
}