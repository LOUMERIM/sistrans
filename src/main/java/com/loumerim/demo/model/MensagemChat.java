package com.loumerim.demo.model;

import com.loumerim.demo.model.enums.RemetenteChat;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Mensagem do chat de uma viagem. A conversa é sempre atrelada a uma
 * TarefaTransporte — o admin fala com o motorista daquela viagem.
 */
@Entity
@Table(name = "mensagem_chat", indexes = {
        @Index(name = "idx_mensagem_chat_tarefa", columnList = "tarefa_id, created_at")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MensagemChat {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tarefa_id", nullable = false)
    private TarefaTransporte tarefa;

    @Enumerated(EnumType.STRING)
    @Column(name = "remetente_tipo", nullable = false, length = 20)
    private RemetenteChat remetenteTipo;

    /** Nome exibido de quem enviou (nome do admin ou do motorista no momento do envio). */
    @Column(name = "remetente_nome", nullable = false, length = 150)
    private String remetenteNome;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String conteudo;

    @Column(nullable = false)
    @Builder.Default
    private boolean lida = false;

    /**
     * Tarjamento (LGPD): quando alguém registrar dado sensível ou de terceiro no
     * campo livre, o conteúdo é substituído em vez de ser apagado.
     */
    @Column(nullable = false)
    @Builder.Default
    private boolean redigida = false;

    @Column(name = "redigida_por", length = 100)
    private String redigidaPor;

    @Column(name = "redigida_em")
    private LocalDateTime redigidaEm;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}