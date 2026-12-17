package com.loumerim.demo.dto.response;

// Resposta de login. Adiciona o flag podeSolicitarViagem, usado pelo front para decidir se mostra ou não a tela de solicitação 

public record LoginResponse(
        String token,
        String tipo,      // "Bearer"
        String role,      // SUPER_ADMIN | ADMIN | MOTORISTA | SOLICITANTE | USUARIO_COMUM
        String nome,
        String usuario,    // login (admin/solicitante/usuário comum) ou cpf (motorista)
        boolean primeiroAcesso,
        boolean podeSolicitarViagem
) {
    // Construtor usado pelo login de motorista (não tem podeSolicitarViagem). */
    public LoginResponse(String token, String role, String nome, String usuario, boolean primeiroAcesso) {
        this(token, "Bearer", role, nome, usuario, primeiroAcesso, false);
    }

    // Construtor usado pelo login de admin/solicitante/usuário comum local (sempre tem podeSolicitarViagem explícito). */
    public LoginResponse(String token, String role, String nome, String usuario, boolean primeiroAcesso, boolean podeSolicitarViagem) {
        this(token, "Bearer", role, nome, usuario, primeiroAcesso, podeSolicitarViagem);
    }
}
