package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.GastoManutencao;
import com.loumerim.demo.model.enums.TipoManutencao;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record GastoManutencaoRequest(

        // Opcional — usa data de hoje se não informado
        LocalDate dataManutencao,

        @NotNull(message = "Tipo de manutenção é obrigatório (PREVENTIVA ou CORRETIVA)")
        TipoManutencao tipoManutencao,

        @NotBlank(message = "Descrição do serviço é obrigatória")
        String descricao,

        @NotNull(message = "Valor total é obrigatório")
        @Positive(message = "Valor total deve ser maior que zero")
        BigDecimal valorTotal,

        @Size(max = 255, message = "Nome da oficina deve ter no máximo 255 caracteres")
        String oficina,

        @PositiveOrZero(message = "KM na manutenção não pode ser negativa")
        BigDecimal kmNaManutencao

) {
    public GastoManutencao toEntity() {
        return GastoManutencao.builder()
                .dataManutencao(dataManutencao != null ? dataManutencao : LocalDate.now())
                .tipoManutencao(tipoManutencao)
                .descricao(descricao)
                .valorTotal(valorTotal)
                .oficina(oficina)
                .kmNaManutencao(kmNaManutencao)
                .build();
    }
}
