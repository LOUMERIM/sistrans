package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

/**
 * SEC-11 (LGPD art. 18): o motorista corrige os PRÓPRIOS dados de contato.
 * Campos opcionais — só os informados (não nulos) são atualizados.
 */
public record AtualizarMeusDadosRequest(

    @Size(max = 20, message = "Telefone deve ter no máximo 20 caracteres")
    String telefone,

    @Email(message = "E-mail inválido")
    @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
    String email
) {
}
