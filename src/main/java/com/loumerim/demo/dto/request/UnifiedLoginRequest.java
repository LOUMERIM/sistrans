package com.loumerim.demo.dto.request;

import jakarta.validation.constraints.NotBlank;

/**
 * DTO do login unificado. O campo "login" aceita:
 *   - Login institucional (para ADMIN/SUPER_ADMIN/SOLICITANTE/USUARIO_COMUM) — ex: "godmin", "secretario.ti", "joao.silva"
 *   - Documento de cadastro (para MOTORISTA) — ex: "1234 5678 9012 34"
 *
 * O backend tenta primeiro a tabela "usuarios" (admin/solicitante/usuário comum); se não encontrar,
 * tenta a tabela "motoristas" pelo documento de cadastro.
 */
public record UnifiedLoginRequest(

    @NotBlank(message = "Login é obrigatório")
    String login,

    /** Pode ser vazia no primeiro acesso do motorista. */
    String senha

) {}
