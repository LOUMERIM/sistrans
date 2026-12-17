package com.loumerim.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Traz do sistema de agendamento da organização os locais publicados (unidades e postos, com endereço e coordenadas), para o
 * endereço mudar num lugar só. Desligado enquanto {@code app.agendamento.url} estiver vazio. Roda todo dia de madrugada
 * e sob demanda (botão "Sincronizar" da tela de locais conhecidos). Nunca derruba nada: sem resposta, só registra o motivo.
 */
@Slf4j
@Service
public class SincronizacaoLocaisService {
    public record Resultado(boolean executada, String mensagem, LocalConhecidoService.ResultadoSincronizacao detalhe) {}

    private final LocalConhecidoService locais;
    private final RestClient cliente;
    private final String url;

    public SincronizacaoLocaisService(LocalConhecidoService locais, @Value("${app.agendamento.url:}") String url) {
        this.locais = locais;
        this.url = url == null ? "" : url.trim().replaceAll("/+$", "");
        SimpleClientHttpRequestFactory fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(5_000);
        fabrica.setReadTimeout(10_000);
        this.cliente = RestClient.builder().requestFactory(fabrica).build();
    }

    @Scheduled(cron = "${app.agendamento.sincronizacao-cron:0 30 3 * * *}")
    public void sincronizarNaMadrugada() {
        if (!url.isEmpty()) {
            sincronizarAgora();
        }
    }

    public Resultado sincronizarAgora() {
        if (url.isEmpty()) {
            return new Resultado(false, "Sincronização desligada: informe app.agendamento.url (AGENDAMENTO_URL) para ligá-la.", null);
        }
        try {
            JsonNode corpo = cliente.get().uri(url + "/api/agendamentos/publico/locais").retrieve().body(JsonNode.class);
            List<LocalConhecidoService.DoAgendamento> recebidos = interpretar(corpo);
            var detalhe = locais.sincronizar(recebidos);
            log.info("Sincronização de locais com o agendamento: {}", detalhe);
            return new Resultado(true, "Sincronizado: " + detalhe.criados() + " novo(s), " + detalhe.atualizados() + " atualizado(s), "
                    + detalhe.desativados() + " desativado(s), " + detalhe.semCoordenadas() + " sem coordenadas no agendamento.", detalhe);
        } catch (Exception e) {
            log.warn("Falha ao sincronizar locais com o agendamento: {}", e.toString());
            return new Resultado(false, "Não foi possível falar com o sistema de agendamento agora. Os locais já cadastrados continuam valendo.", null);
        }
    }

    static List<LocalConhecidoService.DoAgendamento> interpretar(JsonNode corpo) {
        List<LocalConhecidoService.DoAgendamento> lista = new ArrayList<>();
        if (corpo == null || !corpo.isArray()) {
            return lista;
        }
        for (JsonNode n : corpo) {
            lista.add(new LocalConhecidoService.DoAgendamento(
                    n.path("id").isNumber() ? n.path("id").asLong() : null,
                    texto(n, "nome"), texto(n, "tipo"), texto(n, "zonaNome"), texto(n, "municipio"), texto(n, "endereco"),
                    decimal(n, "latitude"), decimal(n, "longitude"), texto(n, "precisao")));
        }
        return lista;
    }

    private static String texto(JsonNode n, String campo) {
        JsonNode v = n.path(campo);
        return v.isMissingNode() || v.isNull() || v.asText().isBlank() ? null : v.asText();
    }

    private static BigDecimal decimal(JsonNode n, String campo) {
        JsonNode v = n.path(campo);
        return v.isNumber() ? v.decimalValue() : null;
    }
}
