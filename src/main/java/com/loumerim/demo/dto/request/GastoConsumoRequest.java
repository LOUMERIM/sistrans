package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record GastoConsumoRequest(

        @NotBlank(message = "Tipo de combustível é obrigatório")
        @Size(max = 50, message = "Tipo de combustível deve ter no máximo 50 caracteres")
        String tipoCombustivel,

        @NotNull(message = "Litros/kWh é obrigatório")
        @Positive(message = "Litros/kWh deve ser maior que zero")
        BigDecimal litrosKwh,

        @Positive(message = "Valor unitário deve ser maior que zero")
        BigDecimal valorUnitario,

        @Positive(message = "Valor total deve ser maior que zero")
        BigDecimal valorTotal,

        @Size(max = 255, message = "Local deve ter no máximo 255 caracteres")
        String postoLocal,

        // Opcional — assume NOW() se não informado
        LocalDateTime dataAbastecimento

) {}
