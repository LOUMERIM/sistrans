package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.enums.TipoOcorrencia;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OcorrenciaIncidenteRequest(
    @NotNull(message = "ID da tarefa é obrigatório") Long tarefaId,
    @NotNull(message = "Tipo de ocorrência é obrigatório") TipoOcorrencia tipo,
    @NotBlank(message = "Descrição é obrigatória") @Size(max = 2000) String descricao,
    @Size(max = 255) String localizacao
) {}
