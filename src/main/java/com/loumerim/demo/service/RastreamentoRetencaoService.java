package com.loumerim.demo.service;

import com.loumerim.demo.repository.RastreamentoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * SEC-07 / SEC-12 (LGPD art. 15/16): retenção dos pontos de GPS.
 *
 * Expurga periodicamente os registros de rastreamento mais antigos que o prazo
 * configurado, para não guardar localização indefinidamente. Configurável por:
 *   app.rastreamento.retencao-dias   (padrão 180)
 *   app.rastreamento.retencao-ativa  (padrão true)
 *   app.rastreamento.retencao-cron   (padrão 03:30 diariamente)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RastreamentoRetencaoService {

    private final RastreamentoRepository repository;

    @Value("${app.rastreamento.retencao-dias:180}")
    private int retencaoDias;

    @Value("${app.rastreamento.retencao-ativa:true}")
    private boolean ativa;

    @Scheduled(cron = "${app.rastreamento.retencao-cron:0 30 3 * * *}")
    @Transactional
    public void expurgar() {
        if (!ativa) return;
        LocalDateTime limite = LocalDateTime.now().minusDays(retencaoDias);
        try {
            int removidos = repository.deleteByDataHoraBefore(limite);
            if (removidos > 0) {
                log.info("Retenção de rastreamento: {} ponto(s) de GPS anteriores a {} removido(s).",
                        removidos, limite);
            }
        } catch (Exception e) {
            log.warn("Falha no expurgo de rastreamento (ignorado): {}", e.toString());
        }
    }
}
