package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.DocumentoVeiculo;
import com.loumerim.demo.model.enums.TipoDocumentoVeiculo;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record DocumentoVeiculoResponse(
    Long id, Long veiculoId, String placaVeiculo, String modeloVeiculo,
    TipoDocumentoVeiculo tipoDocumento, String numero,
    LocalDate dataEmissao, LocalDate dataVencimento,
    boolean vencido, long diasParaVencer,
    String observacoes, LocalDateTime createdAt, LocalDateTime updatedAt
) {
    public static DocumentoVeiculoResponse from(DocumentoVeiculo d) {
        return new DocumentoVeiculoResponse(
            d.getId(), d.getVeiculo().getId(), d.getVeiculo().getPlaca(), d.getVeiculo().getModelo(),
            d.getTipoDocumento(), d.getNumero(), d.getDataEmissao(), d.getDataVencimento(),
            d.isVencido(), d.getDiasParaVencer(), d.getObservacoes(), d.getCreatedAt(), d.getUpdatedAt()
        );
    }
}