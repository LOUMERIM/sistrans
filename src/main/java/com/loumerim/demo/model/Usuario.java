package com.loumerim.demo.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.loumerim.demo.model.enums.RoleUsuario;
import jakarta.persistence.*;
import lombok.*;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

// Usuários administrativos cadastrados localmente (fora do Active Directory).

@Entity
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String login;

    // NULL = conta "espelho" do Active Directory (auto-cadastrada no 1º login,
    // ver AdminAuthService) — quem autentica é o AD, não esta coluna.
    @JsonIgnore
    @Column(length = 100)
    private String senha; // hash BCrypt

    @Column(nullable = false, length = 150)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoleUsuario role;

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Se este usuário pode solicitar viagens — derivado 100% da role (não é mais
     * um campo configurável por usuário): só USUARIO_COMUM não pode. Todo o resto
     * (SUPER_ADMIN, ADMIN, SOLICITANTE) pode, sem exceção nem toggle manual — ver
     * RoleUsuario.podeSolicitarViagem().
     */
    public boolean isPodeSolicitarViagem() {
        return role != null && role.podeSolicitarViagem();
    }
}