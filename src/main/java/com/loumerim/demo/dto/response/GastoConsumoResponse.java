package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.GastoConsumo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record GastoConsumoResponse(
        Long id,
        Long veiculoId,
        String placaVeiculo,
        Long tarefaId,
        Long motoristaId,
        String nomeMotorista,
        LocalDateTime dataAbastecimento,
        String tipoCombustivel,
        BigDecimal litrosKwh,
        BigDecimal valorUnitario,
        BigDecimal valorTotal,
        String postoLocal,
        BigDecimal latitude,
        BigDecimal longitude,
        boolean temRecibo,
        LocalDate reciboExpiraEm,
        LocalDateTime createdAt
) {
    // Nunca inclui os bytes da imagem — só o backend serve reciboImagem, via
    // GET /api/gastos/consumo/{id}/recibo (ver GastoConsumoController).
    public static GastoConsumoResponse from(GastoConsumo g) {
        return new GastoConsumoResponse(
                g.getId(),
                g.getVeiculo().getId(),
                g.getVeiculo().getPlaca(),
                g.getTarefa() != null ? g.getTarefa().getId() : null,
                g.getMotorista() != null ? g.getMotorista().getId() : null,
                g.getMotorista() != null ? g.getMotorista().getNome() : null,
                g.getDataAbastecimento(),
                g.getTipoCombustivel(),
                g.getLitrosKwh(),
                g.getValorUnitario(),
                g.getValorTotal(),
                g.getPostoLocal(),
                g.getLatitude(),
                g.getLongitude(),
                g.getReciboImagem() != null,
                g.getReciboExpiraEm(),
                g.getCreatedAt()
        );
    }
}
