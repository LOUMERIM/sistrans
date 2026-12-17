package com.loumerim.demo.dto.request;

import java.math.BigDecimal;

import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;

import jakarta.validation.constraints.*;

public record VeiculoRequest(

        @NotBlank(message = "Placa é obrigatória")
        @Size(max = 10, message = "Placa deve ter no máximo 10 caracteres")
        String placa,

        @NotBlank(message = "Modelo é obrigatório")
        @Size(max = 100, message = "Modelo deve ter no máximo 100 caracteres")
        String modelo,

        @NotBlank(message = "Marca é obrigatória")
        @Size(max = 100, message = "Marca deve ter no máximo 100 caracteres")
        String marca,

        @Min(value = 1900, message = "Ano de fabricação inválido")
        @Max(value = 2100, message = "Ano de fabricação inválido")
        Integer anoFabricacao,

        @NotNull(message = "Tipo de uso é obrigatório (CARGA ou PASSAGEIRO)")
        TipoUso tipoUso,

        @NotNull(message = "Capacidade é obrigatória")
        @Positive(message = "Capacidade deve ser maior que zero")
        BigDecimal capacidade,

        // Status e KM são opcionais na criação — defaults aplicados na entidade
        StatusVeiculo status,

        @PositiveOrZero(message = "Quilometragem não pode ser negativa")
        BigDecimal quilometragemAtual

) {
    public Veiculo toEntity() {
        return Veiculo.builder()
                .placa(placa.toUpperCase())
                .modelo(modelo)
                .marca(marca)
                .anoFabricacao(anoFabricacao)
                .tipoUso(tipoUso)
                .capacidade(capacidade)
                .status(status != null ? status : StatusVeiculo.DISPONIVEL)
                .quilometragemAtual(quilometragemAtual != null ? quilometragemAtual : BigDecimal.ZERO)
                .build();
    }
}
