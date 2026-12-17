package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.Size;

/**
 * Endereço de uma parada intermediária entre origem e destino.
 *
 * <p>O campo {@code ordem} é ignorado no request — o service reordena as paradas
 * automaticamente com base na posição delas na lista recebida (1, 2, 3...),
 * garantindo consistência mesmo se o cliente enviar ordens fora de sequência.</p>
 *
 * <p>A descrição NÃO usa {@code @NotBlank} de propósito: paradas vazias/em branco
 * são <b>silenciosamente ignoradas</b> pelo service ({@code construirParadas}).
 * Assim, uma linha de parada deixada em branco na UI não faz a solicitação
 * inteira falhar — ela apenas não é criada. (Com {@code @NotBlank} aqui, a
 * validação retornaria 400 antes do service, tornando o "pular vazias" inútil.)</p>
 */
public record ParadaRequest(

    @Size(max = 255, message = "Descrição da parada deve ter no máximo 255 caracteres")
    String descricao

    // ordem é ignorada no request — o service calcula automaticamente.
) {
}
