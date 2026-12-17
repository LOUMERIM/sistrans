package com.loumerim.demo.model;

import com.loumerim.demo.model.enums.TipoDocumentoVeiculo;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Entity
@Table(name = "documento_veiculo")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DocumentoVeiculo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private Veiculo veiculo;

    @Enumerated(EnumType.STRING) @Column(name = "tipo_documento", nullable = false, length = 20)
    private TipoDocumentoVeiculo tipoDocumento;

    @Column(length = 100)
    private String numero;

    @Column(name = "data_emissao")
    private LocalDate dataEmissao;

    @Column(name = "data_vencimento", nullable = false)
    private LocalDate dataVencimento;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public boolean isVencido() {
        return dataVencimento != null && dataVencimento.isBefore(LocalDate.now());
    }

    public long getDiasParaVencer() {
        if (dataVencimento == null) return Long.MAX_VALUE;
        return ChronoUnit.DAYS.between(LocalDate.now(), dataVencimento);
    }
}