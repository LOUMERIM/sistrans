package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.enums.TipoDocumentoVeiculo;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record DocumentoVeiculoRequest(
    @NotNull Long veiculoId,
    @NotNull TipoDocumentoVeiculo tipoDocumento,
    String numero,
    LocalDate dataEmissao,
    @NotNull LocalDate dataVencimento,
    String observacoes
) {}