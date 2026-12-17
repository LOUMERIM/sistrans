package com.loumerim.demo.service;

import com.loumerim.demo.repository.MensagemChatRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Retenção do chat: a conversa de uma viagem só existe para operar a viagem —
 * cumprida a finalidade (viagem encerrada), o histórico é descartado depois
 * de um tempo, pra não sobrecarregar o servidor guardando conversa antiga.
 *
 * A query de expurgo (MensagemChatRepository.expurgarAnterioresA) já existia;
 * faltava só este agendamento pra ela rodar de fato.
 *
 * Configurável por:
 *   app.chat.retencao-dias   (padrão 30)
 *   app.chat.retencao-ativa  (padrão true)
 *   app.chat.retencao-cron   (padrão 03:00 diariamente)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatRetencaoService {

    private final MensagemChatRepository repository;

    @Value("${app.chat.retencao-dias:30}")
    private int retencaoDias;

    @Value("${app.chat.retencao-ativa:true}")
    private boolean ativa;

    @Scheduled(cron = "${app.chat.retencao-cron:0 0 3 * * *}")
    @Transactional
    public void expurgar() {
        if (!ativa) return;
        LocalDateTime limite = LocalDateTime.now().minusDays(retencaoDias);
        try {
            int removidas = repository.expurgarAnterioresA(limite);
            if (removidas > 0) {
                log.info("Retenção de chat: {} mensagem(ns) de viagens encerradas antes de {} removida(s).",
                        removidas, limite);
            }
        } catch (Exception e) {
            log.warn("Falha no expurgo de chat (ignorado): {}", e.toString());
        }
    }
}
