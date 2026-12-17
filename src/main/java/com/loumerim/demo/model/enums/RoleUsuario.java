package com.loumerim.demo.model.enums;

/**
 * Papéis de um usuário no sistema.
 */
public enum RoleUsuario {
    SUPER_ADMIN, //  acesso total, cadastro local (não passa pelo AD)
    ADMIN,        // gestor comum - pode ser local (tabela usuarios) ou autenticado via Active Directory
    SOLICITANTE,   // usuário que solicita viagens (ex: secretário de setor)
    USUARIO_COMUM; // usuário comum, sem privilégios administrativos. Não pode solicitar viagens.

    /**
     * Única role que não pode solicitar viagem é USUARIO_COMUM — todo o resto
     * (SUPER_ADMIN, ADMIN, SOLICITANTE) pode, sem exceção. Fonte única dessa
     * regra — não existe mais um flag configurável por usuário para isso.
     */
    public boolean podeSolicitarViagem() {
        return this != USUARIO_COMUM;
    }
}
