package com.loumerim.demo.model;

import com.loumerim.demo.model.enums.StatusSolicitacao;
import com.loumerim.demo.model.enums.TipoTrajeto;
import com.loumerim.demo.model.enums.TipoUso;
import jakarta.persistence.*;
import lombok.*;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Pedido de viagem feito por um solicitante autorizado (ex: secretário de setor).
 * O admin avalia e pode:
 *   - ACEITAR: gera uma TarefaTransporte com os dados pré-preenchidos.
 *   - RECUSAR: registra um opcional comentário explicando o motivo.
 *
 * <p>As paradas intermediárias entre origem e destino são persistidas na
 * tabela {@code parada_solicitacao}, ordenadas pelo campo {@code ordem}.
 * O número máximo de paradas é controlado em SolicitacaoViagemService.</p>
 */
@Entity
@Table(name = "solicitacao_viagem", indexes = {
    @Index(name = "idx_solicitacao_solicitante", columnList = "solicitante_id"),
    @Index(name = "idx_solicitacao_status",      columnList = "status"),
    @Index(name = "idx_solicitacao_data",        columnList = "data_viagem")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SolicitacaoViagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "solicitante_id", nullable = false)
    private Usuario solicitante;

    @Column(name = "descricao_origem", nullable = false, length = 255)
    private String descricaoOrigem;

    @Column(name = "descricao_destino", nullable = false, length = 255)
    private String descricaoDestino;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_uso", nullable = false, length = 20)
    private TipoUso tipoUso;

    /**
     * Abrangência da viagem — define a regra de antecedência mínima
     * (ver SolicitacaoViagemService.validarAntecedencia).
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_trajeto", nullable = false, length = 20)
    private TipoTrajeto tipoTrajeto;

    /** Preenchido quando tipo_uso = PASSAGEIRO ou MISTO. */
    @Column(name = "qtd_passageiros")
    private Integer qtdPassageiros;

    /** Preenchido quando tipo_uso = CARGA ou MISTO. */
    @Column(name = "kg_carga", precision = 10, scale = 2)
    private BigDecimal kgCarga;

    @Column(name = "data_viagem", nullable = false)
    private LocalDate dataViagem;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    /**
     * Quando true, o próprio solicitante vai dirigir (sem motorista atribuído) —
     * ver SolicitacaoViagemService.criar/editar, que exige documentoSei nesse caso.
     */
    @Column(name = "conduzido_pelo_solicitante", nullable = false)
    @Builder.Default
    private boolean conduzidoPeloSolicitante = false;

    /** Número do documento SEI que autoriza o uso do veículo pelo solicitante. */
    @Column(name = "documento_sei", length = 60)
    private String documentoSei;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private StatusSolicitacao status = StatusSolicitacao.PENDENTE;

    /** Motivo da recusa, preenchido pelo admin quando status = RECUSADA. */
    @Column(name = "comentario_recusa", columnDefinition = "TEXT")
    private String comentarioRecusa;

    /** Tarefa gerada quando a solicitação foi aceita. Nullable até o admin aceitar e criar a tarefa. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tarefa_id")
    private TarefaTransporte tarefa;

    /**
     * Paradas intermediárias entre origem e destino, ordenadas pelo campo
     * {@code ordem}. cascade = ALL + orphanRemoval = true garante que paradas
     * removidas da lista sejam fisicamente apagadas na próxima persistência.
     */
    @OneToMany(mappedBy = "solicitacao", cascade = CascadeType.ALL, orphanRemoval = true,
               fetch = FetchType.EAGER)
    @OrderBy("ordem ASC")
    @Builder.Default
    private List<ParadaSolicitacao> paradas = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
