package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.OcorrenciaIncidente;
import com.loumerim.demo.model.enums.StatusOcorrencia;
import com.loumerim.demo.model.enums.TipoOcorrencia;
import java.time.LocalDateTime;

public record OcorrenciaIncidenteResponse(
    Long id, Long tarefaId, String rotaTarefa, Long motoristaId, String nomeMotorista,
    String placaVeiculo, TipoOcorrencia tipo, String descricao, String localizacao,
    StatusOcorrencia status, String comentarioAdmin, LocalDateTime createdAt, LocalDateTime updatedAt
) {
    public static OcorrenciaIncidenteResponse from(OcorrenciaIncidente o) {
        return new OcorrenciaIncidenteResponse(
            o.getId(),
            o.getTarefa() != null ? o.getTarefa().getId() : null,
            o.getTarefa() != null ? o.getTarefa().getDescricaoOrigem() + " → " + o.getTarefa().getDescricaoDestino() : null,
            o.getMotorista() != null ? o.getMotorista().getId() : null,
            o.getMotorista() != null ? o.getMotorista().getNome() : null,
            o.getTarefa() != null && o.getTarefa().getVeiculo() != null ? o.getTarefa().getVeiculo().getPlaca() : null,
            o.getTipo(), o.getDescricao(), o.getLocalizacao(), o.getStatus(),
            o.getComentarioAdmin(), o.getCreatedAt(), o.getUpdatedAt()
        );
    }
}
