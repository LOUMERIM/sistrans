package com.loumerim.demo.service;

import com.loumerim.demo.dto.response.PosicaoResponse;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.Rastreamento;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.repository.RastreamentoRepository;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

/**
 * Rastreamento por VIAGEM (tarefa), apoiado no Traccar.
 *
 * O app do motorista envia GPS ao Traccar (device por motorista). Aqui:
 *  - posição ao vivo e rota de viagem em andamento vêm do Traccar;
 *  - a rota de viagens concluídas vem do banco (snapshot gravado na conclusão),
 *    para o histórico não depender da retenção do Traccar.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RastreamentoService {

    private final RastreamentoRepository repository;
    private final TarefaTransporteRepository tarefaRepository;
    private final MotoristasRepository motoristaRepository;
    private final TraccarService traccar;

    /** Associa (ou troca) o device de rastreamento de um motorista e registra no Traccar. */
    @Transactional
    public Motoristas associarRastreador(Long motoristaId, String uniqueId) {
        Motoristas motorista = motoristaRepository.findById(motoristaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", motoristaId));
        if (uniqueId == null || uniqueId.isBlank()) {
            throw new IllegalArgumentException("O identificador do rastreador (uniqueId) é obrigatório.");
        }
        motorista.setRastreadorUniqueId(uniqueId.trim());
        motoristaRepository.save(motorista);
        // Cria o device no Traccar (idempotente). Se o Traccar estiver fora, apenas loga.
        traccar.garantirDevice(uniqueId.trim(), motorista.getNome());
        return motorista;
    }

    @Transactional
    public com.loumerim.demo.dto.response.PingResponse registrarPing(
            String email, com.loumerim.demo.dto.request.PingRequest ping) {
        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));

        boolean viagemAtiva = ping.tarefaId() != null && tarefaRepository.findByIdWithRelations(ping.tarefaId())
                .map(t -> t.getStatusTarefa() == StatusTarefa.EM_ANDAMENTO
                        && t.getMotorista() != null
                        && email.equalsIgnoreCase(t.getMotorista().getEmail()))
                .orElse(false);

        if (!viagemAtiva) {
            return new com.loumerim.demo.dto.response.PingResponse(false);
        }

        String uid = motorista.getRastreadorUniqueId();
        if (uid == null || uid.isBlank()) {
            uid = "mot-" + motorista.getId();
            motorista.setRastreadorUniqueId(uid);
            motoristaRepository.save(motorista);
        }
        traccar.garantirDevice(uid, motorista.getNome());

        Instant momento;
        try {
            momento = ping.timestamp() != null ? Instant.parse(ping.timestamp()) : Instant.now();
        } catch (Exception e) {
            momento = Instant.now(); // timestamp malformado → usa o instante atual
        }
        traccar.enviarPosicao(uid, ping.lat(), ping.lon(), momento,
                ping.speed(), ping.accuracy(), ping.battery());

        return new com.loumerim.demo.dto.response.PingResponse(true);
    }

    /** Última posição conhecida do motorista da viagem (ao vivo, via Traccar). */
    @Transactional(readOnly = true)
    public Optional<PosicaoResponse> posicaoAtualDaViagem(Long tarefaId) {
        TarefaTransporte tarefa = buscarTarefa(tarefaId);
        String uid = uniqueIdDoMotorista(tarefa);
        if (uid == null) return Optional.empty();
        return traccar.ultimaPosicao(uid).map(PosicaoResponse::deTraccar);
    }

    /**
     * Rota da viagem:
     *  - CONCLUIDA  → do banco (snapshot da conclusão);
     *  - EM_ANDAMENTO → ao vivo do Traccar (de dataInicio até agora);
     *  - caso contrário → vazio.
     */
    @Transactional(readOnly = true)
    public List<PosicaoResponse> rotaDaViagem(Long tarefaId) {
        TarefaTransporte tarefa = buscarTarefa(tarefaId);

        if (tarefa.getStatusTarefa() == StatusTarefa.CONCLUIDA) {
            return repository.findByTarefaIdOrderByDataHoraAsc(tarefaId)
                    .stream().map(PosicaoResponse::deRastreamento).toList();
        }

        if (tarefa.getStatusTarefa() == StatusTarefa.EM_ANDAMENTO && tarefa.getDataInicio() != null) {
            String uid = uniqueIdDoMotorista(tarefa);
            if (uid == null) return List.of();
            Instant de = paraInstant(tarefa.getDataInicio());
            return traccar.rota(uid, de, Instant.now())
                    .stream().map(PosicaoResponse::deTraccar).toList();
        }

        return List.of();
    }

    /**
     * Grava no banco a rota da viagem recém-concluída (snapshot do Traccar).
     * Chamado dentro da conclusão da tarefa — NUNCA lança, para não desfazer a
     * conclusão caso o Traccar esteja indisponível.
     */
    @Transactional
    public void persistirRotaDaViagem(TarefaTransporte tarefa) {
        try {
            if (!traccar.isHabilitado() || tarefa.getMotorista() == null
                    || tarefa.getVeiculo() == null || tarefa.getDataInicio() == null) {
                return;
            }
            String uid = tarefa.getMotorista().getRastreadorUniqueId();
            if (uid == null || uid.isBlank()) return;

            Instant de = paraInstant(tarefa.getDataInicio());
            Instant ate = tarefa.getDataFim() != null ? paraInstant(tarefa.getDataFim()) : Instant.now();

            var pontos = traccar.rota(uid, de, ate);
            if (pontos.isEmpty()) return;

            var registros = pontos.stream().map(p -> Rastreamento.builder()
                    .veiculo(tarefa.getVeiculo())
                    .tarefa(tarefa)
                    .latitude(BigDecimal.valueOf(p.latitude()))
                    .longitude(BigDecimal.valueOf(p.longitude()))
                    .velocidade(BigDecimal.valueOf(p.velocidadeKmh()))
                    .dataHora(LocalDateTime.ofInstant(p.momento(), ZoneId.systemDefault()))
                    .build()).toList();
            repository.saveAll(registros);
            log.info("Rota da viagem #{} persistida: {} pontos.", tarefa.getId(), registros.size());
        } catch (Exception e) {
            log.warn("Falha ao persistir rota da viagem #{} (ignorado): {}", tarefa.getId(), e.toString());
        }
    }

    // ---- auxiliares ----

    private TarefaTransporte buscarTarefa(Long tarefaId) {
        return tarefaRepository.findByIdWithRelations(tarefaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem", tarefaId));
    }

    private String uniqueIdDoMotorista(TarefaTransporte tarefa) {
        if (tarefa.getMotorista() == null) return null;
        String uid = tarefa.getMotorista().getRastreadorUniqueId();
        return (uid == null || uid.isBlank()) ? null : uid;
    }

    private Instant paraInstant(LocalDateTime ldt) {
        return ldt.atZone(ZoneId.systemDefault()).toInstant();
    }
}
