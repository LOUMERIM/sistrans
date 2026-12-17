package com.loumerim.demo.service;

import com.loumerim.demo.repository.GastoConsumoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

/**
 * Retenção da foto do recibo de abastecimento — "não sobrecarregar o sistema"
 * guardando imagem pra sempre. A data-limite (reciboExpiraEm = envio + N dias)
 * já é congelada por registro no momento do envio (ver
 * GastoConsumoService.registrarAbastecimentoPeloMotorista), então este job só
 * zera reciboImagem/reciboContentType dos registros que já passaram dela — o
 * registro do abastecimento em si (litros, valores, data, local) permanece.
 *
 * Configurável por:
 *   app.abastecimento.recibo-retencao-ativa  (padrão true)
 *   app.abastecimento.recibo-retencao-cron   (padrão 04:00 diariamente)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AbastecimentoRetencaoService {

    private final GastoConsumoRepository repository;

    @Value("${app.abastecimento.recibo-retencao-ativa:true}")
    private boolean ativa;

    @Scheduled(cron = "${app.abastecimento.recibo-retencao-cron:0 0 4 * * *}")
    @Transactional
    public void expurgarRecibos() {
        if (!ativa) return;
        try {
            int expurgados = repository.expurgarRecibosVencidos(LocalDate.now());
            if (expurgados > 0) {
                log.info("Retenção de recibos de abastecimento: {} imagem(ns) expurgada(s) (registro do abastecimento mantido).",
                        expurgados);
            }
        } catch (Exception e) {
            log.warn("Falha no expurgo de recibos de abastecimento (ignorado): {}", e.toString());
        }
    }
}
