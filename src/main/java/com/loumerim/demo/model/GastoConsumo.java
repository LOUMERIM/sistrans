package com.loumerim.demo.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "gasto_consumo", indexes = {
        @Index(name = "idx_consumo_veiculo", columnList = "veiculo_id"),
        @Index(name = "idx_consumo_tarefa",  columnList = "tarefa_id"),
        @Index(name = "idx_consumo_data",    columnList = "data_abastecimento"),
        @Index(name = "idx_consumo_motorista", columnList = "motorista_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GastoConsumo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // N gastos → 1 veículo
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "veiculo_id", nullable = false)
    private Veiculo veiculo;

    // N gastos → 1 tarefa
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tarefa_id")
    private TarefaTransporte tarefa;

    // Motorista que registrou o abastecimento pelo app (nulo em lançamentos
    // manuais do admin, que não passam por um motorista logado).
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "motorista_id")
    private Motoristas motorista;

    @Column(name = "data_abastecimento", nullable = false)
    @Builder.Default
    private LocalDateTime dataAbastecimento = LocalDateTime.now();

    // Ex: "Gasolina", "Diesel", "GNV", "Elétrico", "Etanol"
    @Column(name = "tipo_combustivel", nullable = false, length = 50)
    private String tipoCombustivel;

    // Litros (combustível) ou kWh (elétrico)
    @Column(name = "litros_kwh", nullable = false)
    private BigDecimal litrosKwh;

    @Column(name = "valor_unitario", precision = 10, scale = 4)
    private BigDecimal valorUnitario;

    @Column(name = "valor_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal valorTotal;

    @Column(name = "posto_local")
    private String postoLocal;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    // Foto do recibo enviada pelo motorista — best-effort, pode ser nula
    // (lançamento manual do admin, ou o motorista não anexou foto).
    // SEM @Lob: com @Lob o Hibernate 6 mapeia byte[] pra OID (large object) do
    // Postgres; sem a anotação, mapeia direto pra BYTEA (o tipo real da coluna,
    // ver migração V10) — @Lob aqui causa SchemaManagementException no boot.
    @Column(name = "recibo_imagem")
    private byte[] reciboImagem;

    @Column(name = "recibo_content_type", length = 100)
    private String reciboContentType;

    // Data-limite de retenção da imagem (envio + N dias). Depois dela, o job
    // AbastecimentoRetencaoService zera reciboImagem/reciboContentType — o
    // registro do abastecimento em si permanece.
    @Column(name = "recibo_expira_em")
    private LocalDate reciboExpiraEm;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}