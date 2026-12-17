package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Abastecimento registrado pelo MOTORISTA (POST /api/gastos/consumo/eu, multipart).
 *
 * Sem valorTotal: o servidor sempre recalcula (litrosKwh * valorUnitario) em vez de
 * confiar no valor calculado no app — ver GastoConsumoService.registrarAbastecimentoPeloMotorista.
 */
public record AbastecimentoRequest(

        @NotBlank(message = "Tipo de combustível é obrigatório")
        @Size(max = 50, message = "Tipo de combustível deve ter no máximo 50 caracteres")
        String tipoCombustivel,

        @NotNull(message = "Litros/kWh é obrigatório")
        @Positive(message = "Litros/kWh deve ser maior que zero")
        BigDecimal litrosKwh,

        @NotNull(message = "Valor por unidade é obrigatório")
        @Positive(message = "Valor por unidade deve ser maior que zero")
        BigDecimal valorUnitario,

        @NotNull(message = "Latitude é obrigatória")
        BigDecimal latitude,

        @NotNull(message = "Longitude é obrigatória")
        BigDecimal longitude,

        // Opcional — viagem em andamento no momento do abastecimento, se houver.
        Long tarefaId,

        // Opcional — só usado se o motorista não tiver veiculoAtual atrelado.
        Long veiculoId,

        // Opcional — assume NOW() se não informado.
        LocalDateTime dataAbastecimento

) {}
