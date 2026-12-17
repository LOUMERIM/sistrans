package com.loumerim.demo.dto.response;

/**
 * Resposta de um ping de GPS — diz pro app se ele deve continuar mandando
 * posição. "continuar=false" quando a viagem informada não existe (mais),
 * não pertence ao motorista autenticado, ou já não está EM_ANDAMENTO — o
 * app (tracking.ts) usa isso pra encerrar o rastreamento em background
 * sozinho, mesmo que nunca tenha recebido o "pararRastreamento()" explícito
 * (ex.: viagem concluída pelo admin, ou app reiniciado pelo Android depois
 * que a viagem já tinha terminado).
 */
public record PingResponse(boolean continuar) {
}
