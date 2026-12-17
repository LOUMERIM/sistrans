package com.loumerim.demo.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "rastreamento", indexes = {
        // Índice composto: busca eficiente da última posição por veículo
        @Index(name = "idx_rastreamento_veiculo_data", columnList = "veiculo_id, data_hora DESC")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Rastreamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // N pings → 1 veículo
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private Veiculo veiculo;

    // Viagem à qual este ponto pertence (preenchido no snapshot ao concluir). Opcional.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tarefa_id")
    private TarefaTransporte tarefa;

    // Coordenada Y — BigDecimal com precisão nativa do Java
    private BigDecimal latitude;

    @Column(nullable = false)
    private BigDecimal longitude;

    @Column
    private BigDecimal velocidade;

    @Column(name = "data_hora", nullable = false)
    @Builder.Default
    private LocalDateTime dataHora = LocalDateTime.now();
}