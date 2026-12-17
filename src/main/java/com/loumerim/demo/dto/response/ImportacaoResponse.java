package com.loumerim.demo.dto.response;

import java.util.List;

/** Resultado de uma importação: quantas linhas entraram e, para as que não entraram, o motivo de cada uma. */
public record ImportacaoResponse(String tipo, int total, int importados, List<Erro> erros) {

    public record Erro(int linha, String mensagem) {}

    public int comErro() { return erros.size(); }
}
