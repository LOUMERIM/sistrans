package com.loumerim.demo.dto.response;

/**
 * Sugestão de endereço retornada pela busca, com coordenadas.
 * {@code origem}: LOCAL_CONHECIDO (unidade, posto, sede… cadastrados) ou ENDERECO (mapa público).
 * {@code descricao} é o texto que vira origem/destino; {@code rotulo} e {@code detalhe} são o que a lista mostra.
 */
public record EnderecoSugestaoResponse(String descricao, double latitude, double longitude,
                                       String origem, String rotulo, String detalhe) {}
