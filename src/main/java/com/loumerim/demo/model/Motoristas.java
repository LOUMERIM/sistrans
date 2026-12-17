package com.loumerim.demo.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.loumerim.demo.model.enums.CategoriaCNH;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.model.enums.Tipocontrato;
import jakarta.persistence.*;
import lombok.*;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "motoristas", indexes = {
        @Index(name = "idx_motorista_status",        columnList = "status"),
        @Index(name = "idx_motorista_contrato",      columnList = "data_fim_contrato"),
        @Index(name = "idx_motorista_tipo_contrato", columnList = "tipo_contrato"),
        @Index(name = "idx_motorista_veiculo",       columnList = "veiculo_id"),
        @Index(name = "idx_motorista_validade_cnh",  columnList = "validade_cnh")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Motoristas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, unique = true, length = 20)
    private String cnh;

    @Enumerated(EnumType.STRING)
    @Column(name = "categoria_cnh", nullable = false, length = 5)
    private CategoriaCNH categoriaCnh;

    @Column(name = "validade_cnh", nullable = false)
    private LocalDate validadeCnh;

    @Column(length = 20)
    private String telefone;

    // Identidade interna do motorista (subject do JWT) e login do painel/app —
    // ver MotoristaAuthService. Único, obrigatório.
    @Column(nullable = false, unique = true, length = 150)
    private String email;

    // Hash BCrypt da senha de acesso ao painel do motorista (documento de cadastro + senha).
    @JsonIgnore
    @Column(length = 100)
    private String senha;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private StatusMotorista status = StatusMotorista.DISPONIVEL;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_contrato", nullable = false, length = 20)
    @Builder.Default
    private Tipocontrato tipoContrato = Tipocontrato.TEMPORARIO;

    @Column(name = "data_inicio_contrato")
    private LocalDate dataInicioContrato;
    @Column(name = "data_fim_contrato")
    private LocalDate dataFimContrato;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    /** uniqueId do device do motorista no Traccar ( GPS com este id). */
    @Column(name = "rastreador_unique_id", unique = true, length = 64)
    private String rastreadorUniqueId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @JsonIgnore
    @OneToMany(mappedBy = "motorista", fetch = FetchType.LAZY)
    @Builder.Default
    private List<TarefaTransporte> tarefas = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "veiculo_id")
    private Veiculo veiculoAtual;

    public boolean isContratoVigente() {
        if (tipoContrato == Tipocontrato.EFETIVO) return true;
        if (dataInicioContrato == null) return false;
        LocalDate hoje = LocalDate.now();
        if (hoje.isBefore(dataInicioContrato)) return false;
        if (dataFimContrato == null) return true;
        return !hoje.isAfter(dataFimContrato);
    }

    public boolean isCnhVencida() {
        return validadeCnh != null && validadeCnh.isBefore(LocalDate.now());
    }

    public boolean isDisponivel() {
        return status == StatusMotorista.DISPONIVEL && isContratoVigente();
    }

    public void iniciarRota() { this.status = StatusMotorista.EM_ROTA; }
    public void finalizarRota() { this.status = StatusMotorista.DISPONIVEL; }
    public void inativar() { this.status = StatusMotorista.INATIVO; }
    public void ativar() { this.status = StatusMotorista.DISPONIVEL; }
    public void atrelarVeiculo(Veiculo veiculo) { this.veiculoAtual = veiculo; }
    public void desatrelarVeiculo() { this.veiculoAtual = null; }
}
