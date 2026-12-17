package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.GastoManutencao;
import com.loumerim.demo.model.enums.TipoManutencao;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record GastoManutencaoResponse(
        Long id,
        Long veiculoId,
        String placaVeiculo,
        LocalDate dataManutencao,
        TipoManutencao tipoManutencao,
        String descricao,
        BigDecimal valorTotal,
        String oficina,
        BigDecimal kmNaManutencao,
        LocalDateTime createdAt
) {
    public static GastoManutencaoResponse from(GastoManutencao g) {
        return new GastoManutencaoResponse(
                g.getId(),
                g.getVeiculo().getId(),
                g.getVeiculo().getPlaca(),
                g.getDataManutencao(),
                g.getTipoManutencao(),
                g.getDescricao(),
                g.getValorTotal(),
                g.getOficina(),
                g.getKmNaManutencao(),
                g.getCreatedAt()
        );
    }
}
