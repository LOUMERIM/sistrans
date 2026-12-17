package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;

import java.time.LocalDateTime;
import java.math.BigDecimal;

public record VeiculoResponse(
        Long id,
        String placa,
        String modelo,
        String marca,
        Integer anoFabricacao,
        TipoUso tipoUso,
        BigDecimal capacidade,
        StatusVeiculo status,
        BigDecimal quilometragemAtual,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static VeiculoResponse from(Veiculo v) {
        return new VeiculoResponse(
                v.getId(),
                v.getPlaca(),
                v.getModelo(),
                v.getMarca(),
                v.getAnoFabricacao(),
                v.getTipoUso(),
                v.getCapacidade(),
                v.getStatus(),
                v.getQuilometragemAtual(),
                v.getCreatedAt(),
                v.getUpdatedAt()
        );
    }
}
