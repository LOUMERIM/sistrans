package com.loumerim.demo.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Ponto que a busca de endereço precisa achar sempre e no lugar certo: unidades, postos externos,
 * sede da organização... O mapa público (OpenStreetMap) não conhece esses nomes, então eles ficam aqui.
 */
@Entity
@Table(name = "local_conhecido")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LocalConhecido {
    public static final String ORIGEM_SEED = "SEED";
    public static final String ORIGEM_AGENDAMENTO = "AGENDAMENTO";
    public static final String ORIGEM_MANUAL = "MANUAL";

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Identificador estável (UN-1, UN-2 …, SEDE, AGENDAMENTO-12 …): é por ele que a sincronização reconhece o registro. */
    @Column(nullable = false, unique = true, length = 60)
    private String chave;

    @Column(nullable = false, length = 200)
    private String nome;

    /** Outros nomes pelos quais o local é procurado, separados por ponto e vírgula. */
    @Column(length = 600)
    private String apelidos;

    /** ZONA, POSTO, ORGAO ou OUTRO. */
    @Column(nullable = false, length = 10)
    private String tipo;

    @Column(length = 100)
    private String municipio;

    @Column(length = 255)
    private String endereco;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(nullable = false, precision = 9, scale = 6)
    private BigDecimal longitude;

    /** EXATA (ponto do prédio), RUA (ponto da via) ou CIDADE (centro do município). */
    @Column(length = 10)
    private String precisao;

    /** SEED (migração), AGENDAMENTO (veio do sistema de agendamento) ou MANUAL (editado aqui; a sincronização não mexe). */
    @Column(nullable = false, length = 12)
    @Builder.Default
    private String origem = ORIGEM_MANUAL;

    @Column(name = "id_externo")
    private Long idExterno;

    @Column(nullable = false)
    @Builder.Default
    private boolean ativo = true;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    @PrePersist @PreUpdate
    void carimbar() {
        atualizadoEm = LocalDateTime.now();
    }
}
