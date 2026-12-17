package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.ParadaSolicitacao;

/**
 * Representação de uma parada intermediária devolvida ao frontend.
 * A ordem é informada para o front saber a sequência no trajeto.
 */
public record ParadaResponse(
    Long id,
    Integer ordem,
    String descricao
) {
    public static ParadaResponse from(ParadaSolicitacao p) {
        return new ParadaResponse(p.getId(), p.getOrdem(), p.getDescricao());
    }
}
