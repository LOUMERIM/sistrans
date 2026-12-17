package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.Rastreamento;
import com.loumerim.demo.service.TraccarService;

/**
 * Uma posição GPS para a UI — serve tanto para posição ao vivo (vinda do Traccar)
 * quanto para pontos da rota já persistidos (vindos do banco). Velocidade em km/h;
 * momento em ISO-8601.
 */
public record PosicaoResponse(
        double latitude,
        double longitude,
        double velocidadeKmh,
        String momento
) {
    public static PosicaoResponse deTraccar(TraccarService.PosicaoGps p) {
        return new PosicaoResponse(p.latitude(), p.longitude(), p.velocidadeKmh(),
                p.momento() != null ? p.momento().toString() : null);
    }

    public static PosicaoResponse deRastreamento(Rastreamento r) {
        return new PosicaoResponse(
                r.getLatitude() != null ? r.getLatitude().doubleValue() : 0,
                r.getLongitude() != null ? r.getLongitude().doubleValue() : 0,
                r.getVelocidade() != null ? r.getVelocidade().doubleValue() : 0,
                r.getDataHora() != null ? r.getDataHora().toString() : null);
    }
}
