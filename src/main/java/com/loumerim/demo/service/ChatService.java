package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.MensagemChat;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.enums.RemetenteChat;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.repository.MensagemChatRepository;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import com.loumerim.demo.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Chat da viagem: o setor de transporte (admin) conversa com o motorista
 * responsável por uma viagem AGENDADA ou EM_ANDAMENTO.
 *
 * A entrega é por polling (o front consulta periodicamente) — não há WebSocket,
 * o que mantém a stack igual ao restante do sistema (REST + JWT).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    /**
     * Viagens cujo chat aparece na lista de conversas do ADMIN. Inclui CONCLUIDA
     * (fica em modo leitura — ver {@link #podeEnviar}) porque o setor de
     * transporte pode precisar consultar o histórico depois do fim da viagem
     * (ex.: apurar uma ocorrência). CANCELADA fica de fora: viagem cancelada
     * não gerou serviço, não há o que conversar.
     */
    private static final List<StatusTarefa> STATUS_VISIVEL_ADMIN =
            List.of(StatusTarefa.AGENDADA, StatusTarefa.EM_ANDAMENTO, StatusTarefa.CONCLUIDA);

    /**
     * Viagens cujo chat aparece pro MOTORISTA — só enquanto a viagem está ativa.
     * Ao concluir, a conversa desaparece da lista dele e o acesso direto por
     * tarefaId também passa a ser negado (ver {@link #checarVisibilidadeMotorista}).
     * Isso é deliberado: o motorista não deve mais ver (nem receber) mensagens de
     * uma viagem encerrada — só o admin retém acesso, em modo leitura.
     */
    private static final List<StatusTarefa> STATUS_VISIVEL_MOTORISTA =
            List.of(StatusTarefa.AGENDADA, StatusTarefa.EM_ANDAMENTO);

    /** Só dá pra mandar mensagem nova (dos dois lados) enquanto a viagem está ativa. */
    private static final List<StatusTarefa> STATUS_PODE_ENVIAR =
            List.of(StatusTarefa.AGENDADA, StatusTarefa.EM_ANDAMENTO);

    /** Texto que substitui o conteúdo original de uma mensagem tarjada. */
    private static final String CONTEUDO_TARJADO = "[mensagem removida por conter dado pessoal indevido]";

    private final MensagemChatRepository mensagemRepository;
    private final TarefaTransporteRepository tarefaRepository;
    private final UsuarioRepository usuarioRepository;

    // -------------------------------------------------------
    //  Lista de conversas
    // -------------------------------------------------------

    /** Conversas visíveis para o admin: toda viagem ativa (ou recém-concluída) que já tem motorista. */
    @Transactional(readOnly = true)
    public List<ConversaResumo> listarConversasAdmin() {
        return montarResumos(tarefaRepository.findParaChat(STATUS_VISIVEL_ADMIN), RemetenteChat.MOTORISTA);
    }

    /** Conversas do motorista logado: só as viagens ATIVAS atribuídas a ele (concluída some da lista). */
    @Transactional(readOnly = true)
    public List<ConversaResumo> listarConversasMotorista(String email) {
        var tarefas = tarefaRepository.findParaChatDoMotorista(email, STATUS_VISIVEL_MOTORISTA);
        return montarResumos(tarefas, RemetenteChat.ADMIN);
    }

    /**
     * Monta a prévia de cada conversa (última mensagem + não lidas), ordenando
     * pelas conversas com movimento mais recente. As viagens sem nenhuma mensagem
     * aparecem no fim — mas aparecem, porque é por elas que o admin inicia o papo.
     *
     * @param remetenteNaoLido lado cujas mensagens contam como "não lidas" para quem está olhando.
     */
    private List<ConversaResumo> montarResumos(List<TarefaTransporte> tarefas, RemetenteChat remetenteNaoLido) {
        if (tarefas.isEmpty()) return List.of();

        List<Long> ids = tarefas.stream().map(TarefaTransporte::getId).toList();

        Map<Long, MensagemChat> ultimas = new HashMap<>();
        for (MensagemChat m : mensagemRepository.findUltimaMensagemPorTarefa(ids)) {
            ultimas.put(m.getTarefa().getId(), m);
        }

        Map<Long, Long> naoLidas = new HashMap<>();
        for (Object[] linha : mensagemRepository.contarNaoLidasPorTarefa(ids, remetenteNaoLido)) {
            naoLidas.put((Long) linha[0], (Long) linha[1]);
        }

        return tarefas.stream()
                .map(t -> new ConversaResumo(t, ultimas.get(t.getId()), naoLidas.getOrDefault(t.getId(), 0L)))
                .sorted(Comparator.comparing(ConversaResumo::momentoOrdenacao).reversed())
                .toList();
    }

    // -------------------------------------------------------
    //  Mensagens de uma conversa
    // -------------------------------------------------------

    /**
     * Devolve o histórico da conversa e marca como lidas as mensagens do outro lado.
     *
     * @param leitor quem está abrindo a conversa (ADMIN ou MOTORISTA).
     */
    @Transactional
    public List<MensagemChat> listarMensagens(Long tarefaId, RemetenteChat leitor) {
        TarefaTransporte tarefa = buscarTarefa(tarefaId);
        checarVisibilidade(tarefa, leitor);
        mensagemRepository.marcarComoLidas(tarefaId, oposto(leitor));
        return mensagemRepository.findByTarefaIdOrderByCreatedAtAsc(tarefaId);
    }

    /**
     * Resumo de uma conversa específica. Existe para que o telefone do motorista
     * seja entregue só quando o admin de fato abre a conversa.
     */
    @Transactional(readOnly = true)
    public ConversaResumo buscarConversa(Long tarefaId, RemetenteChat leitor) {
        TarefaTransporte tarefa = buscarTarefa(tarefaId);
        checarVisibilidade(tarefa, leitor);
        var resumos = montarResumos(List.of(tarefa), oposto(leitor));
        return resumos.isEmpty()
                ? new ConversaResumo(tarefa, null, 0L)
                : resumos.get(0);
    }

    /**
     * Motorista não tem mais acesso à conversa de uma viagem que já não está
     * ativa — trata como se a conversa não existisse (mesmo efeito de "sumiu
     * da lista"), mesmo se ele adivinhar/guardar o tarefaId. Admin nunca é
     * bloqueado aqui (ele só perde a capacidade de ENVIAR, ver {@link #podeEnviar}).
     */
    private void checarVisibilidade(TarefaTransporte tarefa, RemetenteChat leitor) {
        if (leitor == RemetenteChat.MOTORISTA && !STATUS_VISIVEL_MOTORISTA.contains(tarefa.getStatusTarefa())) {
            throw new RecursoNaoEncontradoException("Conversa", tarefa.getId());
        }
    }

    @Transactional
    public MensagemChat enviar(Long tarefaId, RemetenteChat remetente, String nomeRemetente, String conteudo) {
        TarefaTransporte tarefa = buscarTarefa(tarefaId);
        checarVisibilidade(tarefa, remetente);

        if (tarefa.getMotorista() == null) {
            throw new IllegalStateException("Esta viagem ainda não tem motorista atribuído — não há com quem conversar.");
        }
        if (!STATUS_PODE_ENVIAR.contains(tarefa.getStatusTarefa())) {
            throw new IllegalStateException(
                "Esta viagem já foi encerrada — a conversa ficou somente leitura. Status atual: " + tarefa.getStatusTarefa());
        }

        MensagemChat m = MensagemChat.builder()
                .tarefa(tarefa)
                .remetenteTipo(remetente)
                .remetenteNome(nomeRemetente)
                .conteudo(conteudo.trim())
                .lida(false)
                .build();

        log.info("Chat: nova mensagem de {} na viagem {}", remetente, tarefaId);
        return mensagemRepository.save(m);
    }

    /**
     * Espelha no chat da viagem um comentário feito pelo admin em outra tela
     * (hoje: tela de ocorrências). Ao contrário de {@link #enviar}, NÃO impede
     * o envio quando a viagem já foi concluída — o comentário sobre uma
     * ocorrência pode acontecer horas ou dias depois do fim da rota, e ainda
     * assim o motorista precisa ver o retorno no chat.
     *
     * <p>Best-effort: se a tarefa não existir, não tiver motorista, ou o
     * conteúdo vier vazio, simplesmente não posta — nunca lança exceção.
     * Quem chama (geralmente {@code OcorrenciaIncidenteService}) não pode
     * falhar a atualização da ocorrência por causa do chat.</p>
     *
     * @return a mensagem salva, ou {@code null} se nada foi postado.
     */
    @Transactional
    public MensagemChat enviarComentarioSistema(Long tarefaId, String nomeRemetente, String conteudo) {
        if (conteudo == null || conteudo.isBlank()) return null;
        if (tarefaId == null) return null;

        TarefaTransporte tarefa = tarefaRepository.findByIdWithRelations(tarefaId).orElse(null);
        if (tarefa == null) {
            log.warn("Chat.comentarioSistema: tarefa {} não encontrada — comentário não espelhado", tarefaId);
            return null;
        }
        if (tarefa.getMotorista() == null) {
            log.warn("Chat.comentarioSistema: tarefa {} sem motorista — comentário não espelhado", tarefaId);
            return null;
        }
        if (tarefa.getStatusTarefa() == StatusTarefa.CANCELADA) {
            log.info("Chat.comentarioSistema: tarefa {} está CANCELADA — comentário não espelhado", tarefaId);
            return null;
        }

        MensagemChat m = MensagemChat.builder()
                .tarefa(tarefa)
                .remetenteTipo(RemetenteChat.ADMIN)
                .remetenteNome(nomeRemetente != null && !nomeRemetente.isBlank() ? nomeRemetente : "Setor de Transporte")
                .conteudo(conteudo.trim())
                .lida(false)
                .build();

        log.info("Chat: comentário-sistema espelhado na viagem {} (admin: {})", tarefaId, m.getRemetenteNome());
        return mensagemRepository.save(m);
    }

    @Transactional(readOnly = true)
    public long contarNaoLidasAdmin() {
        return mensagemRepository.contarNaoLidasAdmin();
    }

    /**
     * Tarja o conteúdo de uma mensagem. Usado quando alguém registra dado sensível ou dado pessoal de terceiro no campo livre.
     * <p>O texto original é substituído e não fica recuperável pela aplicação; a
     * linha permanece para não abrir buraco na conversa e para preservar o rastro
     * de que houve intervenção, com autor e data.</p>
     */
    @Transactional
    public MensagemChat redigir(Long mensagemId, String loginAdmin) {
        MensagemChat m = mensagemRepository.findById(mensagemId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Mensagem", mensagemId));

        if (m.isRedigida()) {
            throw new IllegalStateException("Esta mensagem já foi tarjada.");
        }

        m.setConteudo(CONTEUDO_TARJADO);
        m.setRedigida(true);
        m.setRedigidaPor(loginAdmin);
        m.setRedigidaEm(LocalDateTime.now());

        log.info("Chat: mensagem {} tarjada por {}", mensagemId, loginAdmin);
        return mensagemRepository.save(m);
    }

    @Transactional(readOnly = true)
    public long contarNaoLidasMotorista(String email) {
        return mensagemRepository.contarNaoLidasMotorista(email);
    }

    // -------------------------------------------------------
    //  Apoio
    // -------------------------------------------------------

    /** Nome de exibição do admin: o nome cadastrado, ou o próprio login. */
    @Transactional(readOnly = true)
    public String nomeExibicaoAdmin(String login) {
        return usuarioRepository.findByLogin(login)
                .map(u -> u.getNome() != null && !u.getNome().isBlank() ? u.getNome() : login)
                .orElse(login);
    }

    private TarefaTransporte buscarTarefa(Long tarefaId) {
        return tarefaRepository.findByIdWithRelations(tarefaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Tarefa", tarefaId));
    }

    private RemetenteChat oposto(RemetenteChat r) {
        return r == RemetenteChat.ADMIN ? RemetenteChat.MOTORISTA : RemetenteChat.ADMIN;
    }

    /** Agrupa o que a lista de conversas precisa, antes de virar DTO no controller. */
    public record ConversaResumo(TarefaTransporte tarefa, MensagemChat ultimaMensagem, long naoLidas) {
        /** Conversas sem mensagem caem para o fim da lista. */
        LocalDateTime momentoOrdenacao() {
            return ultimaMensagem != null ? ultimaMensagem.getCreatedAt() : LocalDateTime.MIN;
        }
    }
}