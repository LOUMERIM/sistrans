package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.ParadaRequest;
import com.loumerim.demo.dto.request.SolicitacaoViagemRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.ParadaSolicitacao;
import com.loumerim.demo.model.SolicitacaoViagem;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.Usuario;
import com.loumerim.demo.model.enums.RoleUsuario;
import com.loumerim.demo.model.enums.StatusSolicitacao;
import com.loumerim.demo.model.enums.TipoTrajeto;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.repository.SolicitacaoViagemRepository;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import com.loumerim.demo.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SolicitacaoViagemService {

    public static final long ANTECEDENCIA_MINIMA_DIAS = 3;

    /**
     * Limite máximo de paradas intermediárias por solicitação. Não é exibido
     * explicitamente na UI — quando o solicitante atinge o limite, o botão
     * "Adicionar parada" simplesmente desaparece, sem mostrar mensagem tipo
     * "você atingiu o limite de N paradas". Assim, o sistema evita viagens
     * com rota excessivamente complexa sem expor o número na interface.
     */
    public static final int LIMITE_PARADAS = 20;

    private final SolicitacaoViagemRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final TarefaTransporteRepository tarefaRepository;

    @Transactional
    public SolicitacaoViagem criar(String solicitanteLogin, SolicitacaoViagemRequest request) {
        Usuario solicitante = usuarioRepository.findByLoginAndAtivoTrue(solicitanteLogin)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário", solicitanteLogin));

        if (!solicitante.isPodeSolicitarViagem()) {
            throw new IllegalStateException(
                "Você não tem permissão para solicitar viagens. Fale com seu superior ou secretário do seu setor para solicitar a viagem para você.");
        }

        validarAntecedencia(request.dataViagem(), request.tipoTrajeto());
        validarCamposPorTipoUso(request);
        validarConducaoPropria(request);
        List<ParadaSolicitacao> paradas = construirParadas(request.paradas());

        SolicitacaoViagem s = SolicitacaoViagem.builder()
            .solicitante(solicitante)
            .descricaoOrigem(request.descricaoOrigem())
            .descricaoDestino(request.descricaoDestino())
            .tipoUso(request.tipoUso())
            .tipoTrajeto(request.tipoTrajeto())
            .qtdPassageiros(request.tipoUso() == TipoUso.CARGA ? null : request.qtdPassageiros())
            .kgCarga(request.tipoUso() == TipoUso.PASSAGEIRO ? null : request.kgCarga())
            .dataViagem(request.dataViagem())
            .observacoes(request.observacoes())
            .conduzidoPeloSolicitante(request.conduzidoPeloSolicitante())
            .documentoSei(request.conduzidoPeloSolicitante() ? request.documentoSei().trim() : null)
            .status(StatusSolicitacao.PENDENTE)
            .build();

        // Vincula as paradas à solicitação (o builder não faz isso automaticamente).
        for (ParadaSolicitacao p : paradas) {
            s.getParadas().add(p);
            p.setSolicitacao(s);
        }

        return repository.save(s);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoViagem> listarMinhas(String solicitanteLogin) {
        Usuario solicitante = usuarioRepository.findByLoginAndAtivoTrue(solicitanteLogin)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário", solicitanteLogin));
        return repository.findBySolicitanteIdOrderByCreatedAtDesc(solicitante.getId());
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoViagem> listarTodos() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoViagem> listarPorStatus(StatusSolicitacao status) {
        return repository.findByStatusOrderByCreatedAtDesc(status);
    }

    @Transactional(readOnly = true)
    public SolicitacaoViagem buscarPorId(Long id) {
        return repository.findByIdWithRelations(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação", id));
    }

    @Transactional(readOnly = true)
    public long contarPendentes() {
        return repository.countByStatus(StatusSolicitacao.PENDENTE);
    }

    @Transactional(readOnly = true)
    public long contarConcluidas() {
        return repository.countConcluidas();
    }

    @Transactional
    public SolicitacaoViagem aceitar(Long id) {
        SolicitacaoViagem s = buscarPorId(id);
        if (s.getStatus() != StatusSolicitacao.PENDENTE && s.getStatus() != StatusSolicitacao.EDITADA_PENDENTE) {
            throw new IllegalStateException(
                "Só é possível aceitar solicitações PENDENTE ou EDITADA_PENDENTE. Status atual: " + s.getStatus());
        }
        s.setStatus(StatusSolicitacao.ACEITA);
        return repository.save(s);
    }

    @Transactional
    public SolicitacaoViagem recusar(Long id, String comentario) {
        SolicitacaoViagem s = buscarPorId(id);
        if (s.getStatus() != StatusSolicitacao.PENDENTE && s.getStatus() != StatusSolicitacao.EDITADA_PENDENTE) {
            throw new IllegalStateException(
                "Só é possível recusar solicitações PENDENTE ou EDITADA_PENDENTE. Status atual: " + s.getStatus());
        }
        s.setStatus(StatusSolicitacao.RECUSADA);
        s.setComentarioRecusa(comentario);
        return repository.save(s);
    }

    @Transactional
    public SolicitacaoViagem vincularTarefa(Long solicitacaoId, TarefaTransporte tarefa) {
        SolicitacaoViagem s = buscarPorId(solicitacaoId);
        if (s.getStatus() != StatusSolicitacao.ACEITA) {
            throw new IllegalStateException(
                "Só é possível vincular tarefa a solicitações ACEITA. Status atual: " + s.getStatus());
        }
        s.setTarefa(tarefa);
        return repository.save(s);
    }

    /** Vincula uma viagem recém-criada a uma solicitação aceita, buscando por ID. */
    @Transactional
    public SolicitacaoViagem vincularTarefaPorId(Long solicitacaoId, Long tarefaId) {
        var tarefa = tarefaRepository.findById(tarefaId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Tarefa", tarefaId));
        return vincularTarefa(solicitacaoId, tarefa);
    }

    @Transactional
    public SolicitacaoViagem editar(String solicitanteLogin, Long id, SolicitacaoViagemRequest request) {
        SolicitacaoViagem s = buscarPorId(id);
        if (!s.getSolicitante().getLogin().equals(solicitanteLogin) && s.getSolicitante().getRole() != RoleUsuario.SUPER_ADMIN) {
            throw new IllegalStateException("Você só pode editar suas próprias solicitações.");
        }
        if (s.getStatus() != StatusSolicitacao.ACEITA && s.getStatus() != StatusSolicitacao.EDITADA_PENDENTE) {
            throw new IllegalStateException("Só é possível editar solicitações ACEITA. Status atual: " + s.getStatus());
        }
        validarAntecedencia(request.dataViagem(), request.tipoTrajeto());
        validarCamposPorTipoUso(request);
        validarConducaoPropria(request);
        s.setDescricaoOrigem(request.descricaoOrigem());
        s.setDescricaoDestino(request.descricaoDestino());
        s.setTipoUso(request.tipoUso());
        s.setTipoTrajeto(request.tipoTrajeto());
        s.setQtdPassageiros(request.tipoUso() == TipoUso.CARGA ? null : request.qtdPassageiros());
        s.setKgCarga(request.tipoUso() == TipoUso.PASSAGEIRO ? null : request.kgCarga());
        s.setDataViagem(request.dataViagem());
        if (request.observacoes() != null) s.setObservacoes(request.observacoes());
        s.setConduzidoPeloSolicitante(request.conduzidoPeloSolicitante());
        s.setDocumentoSei(request.conduzidoPeloSolicitante() ? request.documentoSei().trim() : null);

        // Substitui completamente as paradas existentes pelas novas (orphanRemoval
        // apaga as antigas que saíram da lista).
        List<ParadaSolicitacao> novasParadas = construirParadas(request.paradas());
        s.getParadas().clear();
        for (ParadaSolicitacao p : novasParadas) {
            s.getParadas().add(p);
            p.setSolicitacao(s);
        }

        s.setStatus(StatusSolicitacao.EDITADA_PENDENTE);
        s.setComentarioRecusa(null);
        return repository.save(s);
    }

    @Transactional
    public SolicitacaoViagem aceitarEdicao(Long id) {
        SolicitacaoViagem s = buscarPorId(id);
        if (s.getStatus() != StatusSolicitacao.EDITADA_PENDENTE) {
            throw new IllegalStateException("Só é possível aceitar edição de solicitações EDITADA_PENDENTE. Status atual: " + s.getStatus());
        }
        s.setStatus(StatusSolicitacao.ACEITA);
        return repository.save(s);
    }

    // -------------------------------------------------------
    //  Validações e helpers
    // -------------------------------------------------------

    /**
     * Só viagens INTERMUNICIPAL exigem antecedência mínima de {@link #ANTECEDENCIA_MINIMA_DIAS}
     * dias — URBANA pode ser solicitada para qualquer data, inclusive hoje, só não no passado.
     */
    private void validarAntecedencia(LocalDate dataViagem, TipoTrajeto tipoTrajeto) {
        LocalDate hoje = LocalDate.now();
        long dias = ChronoUnit.DAYS.between(hoje, dataViagem);

        if (tipoTrajeto == TipoTrajeto.URBANA) {
            if (dias < 0) {
                throw new IllegalStateException("Data da viagem não pode ser no passado.");
            }
            return;
        }

        if (dias < ANTECEDENCIA_MINIMA_DIAS) {
            throw new IllegalStateException(
                "Solicitação intermunicipal deve ter antecedência mínima de 3 dias, em caso de imediações, " +
                "por favor, contate o setor de transporte.");
        }
    }

    private void validarCamposPorTipoUso(SolicitacaoViagemRequest r) {
        switch (r.tipoUso()) {
            case CARGA -> {
                if (r.kgCarga() == null || r.kgCarga().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalStateException("Para tipo CARGA, informe o peso em kg.");
                }
            }
            case PASSAGEIRO -> {
                if (r.qtdPassageiros() == null || r.qtdPassageiros() <= 0) {
                    throw new IllegalStateException("Para tipo PASSAGEIRO, informe a quantidade de passageiros.");
                }
            }
            case MISTO -> {
                if (r.qtdPassageiros() == null || r.qtdPassageiros() <= 0) {
                    throw new IllegalStateException("Para tipo MISTO, informe a quantidade de passageiros.");
                }
                if (r.kgCarga() == null || r.kgCarga().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalStateException("Para tipo MISTO, informe o peso da carga em kg.");
                }
            }
        }
    }

    /** Quando o solicitante declara que vai dirigir ele mesmo, o documento SEI que autoriza o uso do veículo é obrigatório. */
    private void validarConducaoPropria(SolicitacaoViagemRequest r) {
        if (r.conduzidoPeloSolicitante() && (r.documentoSei() == null || r.documentoSei().isBlank())) {
            throw new IllegalStateException(
                "Informe o número do documento SEI que autoriza o uso do veículo para você mesmo dirigir.");
        }
    }

    /**
     * Constrói a lista de ParadaSolicitacao a partir da lista de ParadaRequest.
     *
     * <p>A ordem é atribuída automaticamente pela posição na lista (1, 2, 3...),
     * ignorando qualquer campo de ordem que o cliente tenha enviado. Limite
     * silencioso: LIMITE_PARADAS (20) — exceder lança IllegalStateException sem
     * mencionar o número, alinhado à política de UI não explicita.</p>
     */
    private List<ParadaSolicitacao> construirParadas(List<ParadaRequest> requestParadas) {
        if (requestParadas == null || requestParadas.isEmpty()) {
            return List.of();
        }
        if (requestParadas.size() > LIMITE_PARADAS) {
            // Mensagem genérica, sem revelar o limite numérico (política de UI).
            throw new IllegalStateException(
                "Quantidade de paradas excede o limite permitido. " +
                "Considere dividir a viagem em solicitações separadas.");
        }

        List<ParadaSolicitacao> paradas = new ArrayList<>(requestParadas.size());
        for (int i = 0; i < requestParadas.size(); i++) {
            ParadaRequest req = requestParadas.get(i);
            if (req == null || req.descricao() == null || req.descricao().isBlank()) {
                continue; // ignora paradas vazias
            }
            ParadaSolicitacao p = ParadaSolicitacao.builder()
                .ordem(i + 1)  // 1-indexado
                .descricao(req.descricao().trim())
                .build();
            paradas.add(p);
        }
        // Reordena caso algumas tenham sido puladas por estarem vazias
        for (int i = 0; i < paradas.size(); i++) {
            paradas.get(i).setOrdem(i + 1);
        }
        return paradas;
    }
}
