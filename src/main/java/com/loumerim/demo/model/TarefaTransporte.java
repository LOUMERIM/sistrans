package com.loumerim.demo.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.model.enums.TipoUso;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "tarefa_transporte")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TarefaTransporte {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "veiculo_id")
    private Veiculo veiculo;

    @Enumerated(EnumType.STRING) @Column(name = "tipo_uso", nullable = false, length = 20)
    private TipoUso tipoUso;

    @Column(name = "descricao_origem", nullable = false)
    private String descricaoOrigem;

    @Column(name = "descricao_destino", nullable = false)
    private String descricaoDestino;

    @Column(name = "km_esperada")
    private BigDecimal kmEsperada;

    @Column(name = "km_rodada")
    private BigDecimal kmRodada;

    @Enumerated(EnumType.STRING) @Column(name = "status_tarefa", nullable = false, length = 20)
    @Builder.Default
    private StatusTarefa statusTarefa = StatusTarefa.AGENDADA;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @JsonIgnore @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "motorista_id")
    private Motoristas motorista;

    @Column(name = "data_agendada")
    private LocalDate dataAgendada;

    @Column(name = "data_inicio")
    private LocalDateTime dataInicio;

    @Column(name = "data_fim")
    private LocalDateTime dataFim;

    @Column(name = "km_inicio_odometro", precision = 12, scale = 2)
    private BigDecimal kmInicioOdometro;

    @Column(name = "km_final_odometro", precision = 12, scale = 2)
    private BigDecimal kmFinalOdometro;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @JsonIgnore @OneToMany(mappedBy = "tarefa", fetch = FetchType.LAZY)
    @Builder.Default
    private List<GastoConsumo> gastosConsumo = new ArrayList<>();

    public void iniciar() { this.statusTarefa = StatusTarefa.EM_ANDAMENTO; this.dataInicio = LocalDateTime.now(); }
    public void concluir(BigDecimal kmRodada) { this.kmRodada = kmRodada; this.statusTarefa = StatusTarefa.CONCLUIDA; this.dataFim = LocalDateTime.now(); }
    public void cancelar(String motivo) { this.statusTarefa = StatusTarefa.CANCELADA; this.observacoes = motivo; this.dataFim = LocalDateTime.now(); }
}
