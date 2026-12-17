package com.loumerim.demo.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Parada intermediária entre origem e destino de uma SolicitacaoViagem.
 *
 * <p>A ordem das paradas no trajeto é preservada pelo campo {@code ordem}
 * (1, 2, 3...), permitindo que a UI exiba a rota como Origem → Parada 1 →
 * Parada 2 → ... → Destino.</p>
 *
 * <p>O limite máximo de paradas por solicitação é controlado no service
 * ({@link com.loumerim.demo.service.SolicitacaoViagemService#LIMITE_PARADAS}),
 * sem ser exposto explicitamente na UI — quando o solicitante atinge o
 * limite, o botão "Adicionar parada" simplesmente desaparece, sem mostrar
 * o número máximo.</p>
 */
@Entity
@Table(name = "parada_solicitacao", indexes = {
    @Index(name = "idx_parada_solicitacao", columnList = "solicitacao_id, ordem")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParadaSolicitacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "solicitacao_id", nullable = false)
    @JsonIgnore
    private SolicitacaoViagem solicitacao;

    /** Ordem da parada no trajeto (1 = primeira parada, 2 = segunda, etc.). */
    @Column(nullable = false)
    private Integer ordem;

    @Column(name = "descricao", nullable = false, length = 255)
    private String descricao;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
