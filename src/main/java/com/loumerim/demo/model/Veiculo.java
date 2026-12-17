package com.loumerim.demo.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Enumerated;
import jakarta.persistence.EnumType;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.math.BigDecimal;

@Entity
@Table(name = "veiculo")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Veiculo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String placa;

    @Column(nullable = false, length = 100)
    private String modelo;

    @Column(nullable = false, length = 100)
    private String marca;

    @Column(name = "ano_fabricacao")
    private Integer anoFabricacao;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_uso", nullable = false, length = 20)
    private TipoUso tipoUso;

    // kg para CARGA | número de assentos para PASSAGEIRO
    @Column(nullable = false)
    private BigDecimal capacidade;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private StatusVeiculo status = StatusVeiculo.DISPONIVEL;

    @Column(name = "quilometragem_atual", nullable = false)
    @Builder.Default
    private BigDecimal quilometragemAtual = BigDecimal.ZERO;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // -------------------------------------------------------
    //  Relacionamentos (LAZY para não sobrecarregar memória)
    // -------------------------------------------------------

    @JsonIgnore
    @OneToMany(mappedBy = "veiculo", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<TarefaTransporte> tarefas = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "veiculo", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<GastoConsumo> gastosConsumo = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "veiculo", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<GastoManutencao> gastosManutencao = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "veiculo", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    @Builder.Default
    private List<Rastreamento> rastreamentos = new ArrayList<>();

    // -------------------------------------------------------
    //  Métodos de negócio
    // -------------------------------------------------------

    /** Soma a KM rodada ao odômetro e marca o veículo como DISPONÍVEL */
    public void concluirTarefa(BigDecimal kmRodada) {
        this.quilometragemAtual = this.quilometragemAtual.add(kmRodada);
        this.status = StatusVeiculo.DISPONIVEL;
    }

    /** Marca o veículo como EM_ROTA ao iniciar uma tarefa */
    public void iniciarTarefa() {
        this.status = StatusVeiculo.EM_ROTA;
    }

    /** Marca o veículo como em manutenção */
    public void enviarParaManutencao() {
        this.status = StatusVeiculo.MANUTENCAO;
    }
}
