package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotNull;

/**
 * Ponto de GPS enviado pelo APP do motorista (POST /api/rastreamento/ping).
 *
 * O backend resolve o motorista pelo token, garante o device no Traccar e
 * repassa a posição ao protocolo OsmAnd (porta 5055). Assim o app nunca fala
 * direto com o Traccar nem precisa conhecer o rastreador_unique_id.
 */
public record PingRequest(

        /** Viagem em andamento (informativo; o Traccar rastreia por device, não por viagem). */
        Long tarefaId,

        @NotNull(message = "lat é obrigatória")
        Double lat,

        @NotNull(message = "lon é obrigatória")
        Double lon,

        /** Momento da fixação em ISO-8601. Se nulo, o backend usa o instante atual. */
        String timestamp,

        /** Velocidade em km/h (opcional). */
        Double speed,

        /** Precisão horizontal em metros (opcional). */
        Double accuracy,

        /** Nível de bateria 0..100 (opcional). */
        Integer battery

) {}
