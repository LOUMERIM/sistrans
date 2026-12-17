package com.loumerim.demo.model;

import com.loumerim.demo.model.enums.TipoManutencao;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "gasto_manutencao", indexes = {
        @Index(name = "idx_manutencao_veiculo", columnList = "veiculo_id"),
        @Index(name = "idx_manutencao_data",    columnList = "data_manutencao")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GastoManutencao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // N manutenções → 1 veículo
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private Veiculo veiculo;

    @Column(name = "data_manutencao", nullable = false)
    @Builder.Default
    private LocalDate dataManutencao = LocalDate.now();

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_manutencao", nullable = false, length = 20)
    private TipoManutencao tipoManutencao;

    // Descrição do serviço realizado
    @Column(nullable = false, columnDefinition = "TEXT")
    private String descricao;

    @Column(name = "valor_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal valorTotal;

    @Column(length = 255)
    private String oficina;

    // KM do veículo no momento da manutenção
    @Column(name = "km_na_manutencao", precision = 12, scale = 2)
    private BigDecimal kmNaManutencao;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}