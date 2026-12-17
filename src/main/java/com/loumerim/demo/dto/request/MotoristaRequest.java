package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.enums.CategoriaCNH;
import com.loumerim.demo.model.enums.Tipocontrato;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record MotoristaRequest(

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 150, message = "Nome deve ter no máximo 150 caracteres")
    String nome,

    @NotBlank(message = "CNH é obrigatória")
    @Size(max = 20, message = "CNH deve ter no máximo 20 caracteres")
    String cnh,

    @NotNull(message = "Categoria da CNH é obrigatória")
    CategoriaCNH categoriaCnh,

    @NotNull(message = "Validade da CNH é obrigatória")
    LocalDate validadeCnh,

    @Size(max = 20, message = "Telefone deve ter no máximo 20 caracteres")
    String telefone,

    @NotBlank(message = "E-mail é obrigatório")
    @Email(message = "E-mail inválido")
    @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
    String email,

    @NotNull(message = "Tipo de contrato é obrigatório (EFETIVO ou TEMPORARIO)")
    Tipocontrato tipoContrato,

    @NotNull(message = "Data de início do contrato é obrigatória")
    LocalDate dataInicioContrato,

    LocalDate dataFimContrato,

    String observacoes

) {
    public Motoristas toEntity() {
        boolean efetivo = tipoContrato == Tipocontrato.EFETIVO;
        return Motoristas.builder()
                .nome(nome)
                .cnh(cnh)
                .categoriaCnh(categoriaCnh)
                .validadeCnh(validadeCnh)
                .telefone(telefone)
                .email(email == null ? null : email.trim())
                .tipoContrato(tipoContrato)
                .dataInicioContrato(dataInicioContrato)
                .dataFimContrato(efetivo ? null : dataFimContrato)
                .observacoes(observacoes)
                .build();
    }
}