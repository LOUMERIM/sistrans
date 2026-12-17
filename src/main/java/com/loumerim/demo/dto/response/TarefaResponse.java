package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.model.enums.TipoUso;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.math.BigDecimal;

public record TarefaResponse(
    Long id, Long veiculoId, String placaVeiculo, String modeloVeiculo,
    Long motoristaId, String nomeMotorista, String descricaoOrigem, String descricaoDestino,
    BigDecimal kmEsperada, BigDecimal kmRodada, StatusTarefa statusTarefa, String observacoes,
    LocalDate dataAgendada, LocalDateTime dataInicio, LocalDateTime dataFim, LocalDateTime createdAt,
    TipoUso tipoUso, BigDecimal kmInicioOdometro, BigDecimal kmFinalOdometro
) {
    public static TarefaResponse from(TarefaTransporte t) {
        return new TarefaResponse(
            t.getId(),
            t.getVeiculo() != null ? t.getVeiculo().getId() : null,
            t.getVeiculo() != null ? t.getVeiculo().getPlaca() : null,
            t.getVeiculo() != null ? t.getVeiculo().getModelo() : null,
            t.getMotorista() != null ? t.getMotorista().getId() : null,
            t.getMotorista() != null ? t.getMotorista().getNome() : null,
            t.getDescricaoOrigem(), t.getDescricaoDestino(),
            t.getKmEsperada(), t.getKmRodada(), t.getStatusTarefa(), t.getObservacoes(),
            t.getDataAgendada(), t.getDataInicio(), t.getDataFim(), t.getCreatedAt(),
            t.getTipoUso(), t.getKmInicioOdometro(), t.getKmFinalOdometro()
        );
    }
}
