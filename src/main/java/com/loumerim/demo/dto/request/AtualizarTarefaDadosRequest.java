package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.enums.TipoUso;
import java.time.LocalDate;

/** Usado ao aceitar edição de solicitação que já tem tarefa vinculada. */
public record AtualizarTarefaDadosRequest(
    String descricaoOrigem,
    String descricaoDestino,
    TipoUso tipoUso,
    LocalDate dataAgendada
) {}
