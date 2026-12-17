package com.loumerim.demo.model;

import com.loumerim.demo.model.enums.StatusOcorrencia;
import com.loumerim.demo.model.enums.TipoOcorrencia;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "ocorrencia_incidente")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OcorrenciaIncidente {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tarefa_id", nullable = false)
    private TarefaTransporte tarefa;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "motorista_id", nullable = false)
    private Motoristas motorista;

    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30)
    private TipoOcorrencia tipo;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String descricao;

    @Column(length = 255)
    private String localizacao;

    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    @Builder.Default
    private StatusOcorrencia status = StatusOcorrencia.REGISTRADA;

    @Column(name = "comentario_admin", columnDefinition = "TEXT")
    private String comentarioAdmin;

    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
    @UpdateTimestamp @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
