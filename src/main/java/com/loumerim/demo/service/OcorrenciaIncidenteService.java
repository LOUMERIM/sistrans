package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.AtualizarOcorrenciaRequest;
import com.loumerim.demo.dto.request.OcorrenciaIncidenteRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.OcorrenciaIncidente;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.StatusOcorrencia;
import com.loumerim.demo.model.enums.TipoOcorrencia;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.repository.OcorrenciaIncidenteRepository;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class OcorrenciaIncidenteService {

    private final OcorrenciaIncidenteRepository repository;
    private final TarefaTransporteRepository tarefaRepository;
    private final MotoristasRepository motoristaRepository;
    /** Injetado para espelhar o comentário do admin no chat da viagem. */
    private final ChatService chatService;

    /**
     * Motorista registra nova ocorrência.
     *
     * BUG FIX (erro 500): antes o método salvava e retornava a entidade direto,
     * mas ao serializar OcorrenciaIncidenteResponse.from() acessava tarefa.veiculo
     * (lazy) fora da sessão Hibernate → LazyInitializationException → 500.
     * A ocorrência era salva (por isso aparecia ao atualizar), mas o response falhava.
     *
     * CORREÇÃO: após repository.save(), recarregamos com findByIdWithRelations()
     * (que faz JOIN FETCH de tarefa + veiculo + motorista) dentro da mesma transação.
     */
    @Transactional
    public OcorrenciaIncidente criar(String email, OcorrenciaIncidenteRequest request) {
        log.debug("Registrando ocorrência: tarefaId={}, tipo={}", request.tarefaId(), request.tipo());

        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));

        TarefaTransporte tarefa = tarefaRepository.findById(request.tarefaId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Tarefa", request.tarefaId()));

        if (tarefa.getMotorista() == null || !tarefa.getMotorista().getId().equals(motorista.getId())) {
            throw new IllegalStateException("Você só pode registrar ocorrências em tarefas atribuídas a você.");
        }

        OcorrenciaIncidente o = OcorrenciaIncidente.builder()
            .tarefa(tarefa)
            .motorista(motorista)
            .tipo(request.tipo())
            .descricao(request.descricao())
            .localizacao(request.localizacao())
            .status(StatusOcorrencia.REGISTRADA)
            .build();

        OcorrenciaIncidente salvo = repository.save(o);

        // ── CORREÇÃO DO BUG 500 ──
        // Recarrega com JOIN FETCH para que a serialização do response não falhe
        // ao acessar tarefa.veiculo (lazy). Sem isto, a sessão Hibernate fecha após
        // o save e o acesso ao proxy lazy lança LazyInitializationException → 500.
        return repository.findByIdWithRelations(salvo.getId())
            .orElse(salvo);
    }

    @Transactional(readOnly = true)
    public List<OcorrenciaIncidente> listarTodos() {
        return repository.findAllWithRelations();
    }

    @Transactional(readOnly = true)
    public List<OcorrenciaIncidente> listarPorMotorista(String email) {
        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));
        return repository.findByMotoristaIdWithRelations(motorista.getId());
    }

    @Transactional(readOnly = true)
    public OcorrenciaIncidente buscarPorId(Long id) {
        return repository.findByIdWithRelations(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Ocorrência", id));
    }

    @Transactional(readOnly = true)
    public long contarRegistradas() {
        return repository.countByStatus(StatusOcorrencia.REGISTRADA);
    }

    /**
     * Admin atualiza status e/ou comentário de uma ocorrência.
     *
     * <p>Quando o admin escreve um comentário (ou altera um comentário existente),
     * o texto é espelhado no chat da viagem correspondente — assim o motorista
     * vê o retorno no chat, em contexto com a própria ocorrência, e pode responder
     * dali sem precisar abrir a aba de ocorrências.</p>
     *
     * <p>O espelhamento é best-effort: se o chat não puder receber a mensagem
     * (tarefa cancelada, sem motorista, etc.), a ocorrência ainda assim é
     * atualizada normalmente.</p>
     */
    @Transactional
    public OcorrenciaIncidente atualizar(Long id, AtualizarOcorrenciaRequest request) {
        OcorrenciaIncidente o = buscarPorId(id);

        if (request.status() != null && !request.status().isBlank()) {
            o.setStatus(StatusOcorrencia.valueOf(request.status()));
        }

        String comentarioAnterior = o.getComentarioAdmin();
        boolean comentarioMudou = request.comentarioAdmin() != null
                && !request.comentarioAdmin().isBlank()
                && !request.comentarioAdmin().equals(comentarioAnterior);

        if (request.comentarioAdmin() != null) {
            o.setComentarioAdmin(request.comentarioAdmin());
        }

        OcorrenciaIncidente salvo = repository.save(o);

        // ── Espelha o comentário no chat da viagem ──
        // Best-effort: nunca derruba a atualização da ocorrência por causa do chat.
        if (comentarioMudou) {
            try {
                String prefixo = "[Ocorrência #" + salvo.getId() + " — " + labelTipo(salvo.getTipo()) + "] ";
                String nomeAdmin = "Setor de Transporte";
                chatService.enviarComentarioSistema(
                        salvo.getTarefa() != null ? salvo.getTarefa().getId() : null,
                        nomeAdmin,
                        prefixo + request.comentarioAdmin().trim());
                log.info("Comentário da ocorrência {} espelhado no chat da viagem {}",
                        salvo.getId(), salvo.getTarefa() != null ? salvo.getTarefa().getId() : null);
            } catch (Exception e) {
                log.warn("Falha ao espelhar comentário da ocorrência {} no chat: {}", salvo.getId(), e.getMessage());
            }
        }

        return salvo;
    }

    private String labelTipo(TipoOcorrencia tipo) {
        if (tipo == null) return "OCORRÊNCIA";
        return switch (tipo) {
            case ACIDENTE -> "Acidente";
            case AVARIA_CARGA -> "Avaria na Carga";
            case PROBLEMA_MECANICO -> "Problema Mecânico";
            case ATRASO -> "Atraso";
            case DESVIO_ROTA -> "Desvio de Rota";
            case OUTRO -> "Ocorrência";
        };
    }
}
