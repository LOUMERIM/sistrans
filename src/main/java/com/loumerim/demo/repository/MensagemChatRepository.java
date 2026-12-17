package com.loumerim.demo.repository;

import com.loumerim.demo.model.MensagemChat;
import com.loumerim.demo.model.enums.RemetenteChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MensagemChatRepository extends JpaRepository<MensagemChat, Long> {

    /**
     * Histórico da conversa. O join fetch da tarefa evita depender do proxy lazy
     * na hora de montar o response (a serialização acontece fora da transação).
     */
    @Query("""
        SELECT m FROM MensagemChat m
        JOIN FETCH m.tarefa t
        WHERE t.id = :tarefaId
        ORDER BY m.createdAt ASC, m.id ASC
    """)
    List<MensagemChat> findByTarefaIdOrderByCreatedAtAsc(@Param("tarefaId") Long tarefaId);

    /** Marca como lidas as mensagens enviadas pelo OUTRO lado da conversa. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE MensagemChat m SET m.lida = true
        WHERE m.tarefa.id = :tarefaId AND m.remetenteTipo = :remetente AND m.lida = false
    """)
    int marcarComoLidas(@Param("tarefaId") Long tarefaId, @Param("remetente") RemetenteChat remetente);

    /** Última mensagem de cada uma das tarefas informadas (para a prévia na lista de conversas). */
    @Query("""
        SELECT m FROM MensagemChat m
        WHERE m.id IN (
            SELECT MAX(m2.id) FROM MensagemChat m2
            WHERE m2.tarefa.id IN :tarefaIds
            GROUP BY m2.tarefa.id
        )
    """)
    List<MensagemChat> findUltimaMensagemPorTarefa(@Param("tarefaIds") List<Long> tarefaIds);

    /** [tarefaId, quantidade] de mensagens não lidas enviadas por um dos lados. */
    @Query("""
        SELECT m.tarefa.id, COUNT(m) FROM MensagemChat m
        WHERE m.tarefa.id IN :tarefaIds AND m.remetenteTipo = :remetente AND m.lida = false
        GROUP BY m.tarefa.id
    """)
    List<Object[]> contarNaoLidasPorTarefa(@Param("tarefaIds") List<Long> tarefaIds,
                                           @Param("remetente") RemetenteChat remetente);

    /** Total de mensagens de motoristas ainda não lidas pelo admin (viagens ativas ou recém-concluídas). */
    @Query("""
        SELECT COUNT(m) FROM MensagemChat m
        WHERE m.remetenteTipo = com.loumerim.demo.model.enums.RemetenteChat.MOTORISTA
          AND m.lida = false
          AND m.tarefa.statusTarefa IN (com.loumerim.demo.model.enums.StatusTarefa.AGENDADA,
                                        com.loumerim.demo.model.enums.StatusTarefa.EM_ANDAMENTO,
                                        com.loumerim.demo.model.enums.StatusTarefa.CONCLUIDA)
    """)
    long contarNaoLidasAdmin();

    /**
     * Total de mensagens do admin ainda não lidas por um motorista — só de
     * viagens ATIVAS (concluída não entra: o motorista perde acesso àquela
     * conversa, então uma "não lida" de lá viraria um badge fantasma pra uma
     * tela que ele não consegue mais abrir).
     */
    @Query("""
        SELECT COUNT(m) FROM MensagemChat m
        WHERE m.remetenteTipo = com.loumerim.demo.model.enums.RemetenteChat.ADMIN
          AND m.lida = false
          AND lower(m.tarefa.motorista.email) = lower(:email)
          AND m.tarefa.statusTarefa IN (com.loumerim.demo.model.enums.StatusTarefa.AGENDADA,
                                        com.loumerim.demo.model.enums.StatusTarefa.EM_ANDAMENTO)
    """)
    long contarNaoLidasMotorista(@Param("email") String email);
    /**
     * Quantas mensagens seriam eliminadas pelo expurgo — usado para registrar o
     * volume na auditoria antes de apagar, já que o DELETE não devolve detalhe.
     */
    @Query("""
        SELECT COUNT(m) FROM MensagemChat m
        WHERE m.tarefa.dataFim IS NOT NULL
          AND m.tarefa.dataFim < :limite
    """)
    long contarExpiradas(@Param("limite") LocalDateTime limite);
 
    /**
     * Elimina as mensagens de viagens encerradas (concluídas ou canceladas)
     * antes do limite informado. A conversa só existe para operar a viagem;
     * cumprida a finalidade, o histórico é descartado.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM MensagemChat m
        WHERE m.tarefa.id IN (
            SELECT t.id FROM TarefaTransporte t
            WHERE t.dataFim IS NOT NULL AND t.dataFim < :limite
        )
    """)
    int expurgarAnterioresA(@Param("limite") LocalDateTime limite);
}
