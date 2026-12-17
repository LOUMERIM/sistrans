package com.loumerim.demo.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

/**
 * Linhas de uma planilha já lidas pelo front. Cada linha traz o número dela no arquivo (a 1ª de dados é a 2, depois
 * do cabeçalho) e os valores por nome de coluna (ex.: "placa", "tipo_uso"), para o relatório de erros apontar a linha certa.
 */
public record ImportacaoRequest(
        @NotEmpty(message = "O arquivo não tem nenhuma linha de dados.")
        @Size(max = ImportacaoRequest.MAXIMO_LINHAS, message = "Importe no máximo " + ImportacaoRequest.MAXIMO_LINHAS + " linhas por vez.")
        List<@Valid Linha> linhas
) {
    public static final int MAXIMO_LINHAS = 1000;

    public record Linha(int numero, Map<String, String> valores) {}
}
