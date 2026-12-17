package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.ParadaSolicitacao;
import com.loumerim.demo.model.SolicitacaoViagem;
import com.loumerim.demo.model.enums.StatusSolicitacao;
import com.loumerim.demo.model.enums.TipoTrajeto;
import com.loumerim.demo.model.enums.TipoUso;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record SolicitacaoViagemResponse(
    Long id,
    Long solicitanteId,
    String solicitanteNome,
    String solicitanteLogin,
    String descricaoOrigem,
    String descricaoDestino,
    TipoUso tipoUso,
    TipoTrajeto tipoTrajeto,
    Integer qtdPassageiros,
    BigDecimal kgCarga,
    LocalDate dataViagem,
    String observacoes,
    boolean conduzidoPeloSolicitante,
    String documentoSei,
    StatusSolicitacao status,
    String comentarioRecusa,
    Long tarefaId,
    List<ParadaResponse> paradas,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static SolicitacaoViagemResponse from(SolicitacaoViagem s) {
        List<ParadaResponse> paradasDto = s.getParadas() == null
            ? List.of()
            : s.getParadas().stream()
                .sorted(Comparator.comparingInt(ParadaSolicitacao::getOrdem))
                .map(ParadaResponse::from)
                .toList();
        return new SolicitacaoViagemResponse(
            s.getId(),
            s.getSolicitante() != null ? s.getSolicitante().getId() : null,
            s.getSolicitante() != null ? s.getSolicitante().getNome() : null,
            s.getSolicitante() != null ? s.getSolicitante().getLogin() : null,
            s.getDescricaoOrigem(),
            s.getDescricaoDestino(),
            s.getTipoUso(),
            s.getTipoTrajeto(),
            s.getQtdPassageiros(),
            s.getKgCarga(),
            s.getDataViagem(),
            s.getObservacoes(),
            s.isConduzidoPeloSolicitante(),
            s.getDocumentoSei(),
            s.getStatus(),
            s.getComentarioRecusa(),
            s.getTarefa() != null ? s.getTarefa().getId() : null,
            paradasDto,
            s.getCreatedAt(),
            s.getUpdatedAt()
        );
    }
}
