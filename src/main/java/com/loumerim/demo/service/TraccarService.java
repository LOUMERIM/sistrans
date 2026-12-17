package com.loumerim.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

/**
 * Cliente da API REST do Traccar (motor de rastreamento GPS).
 *
 * O app do motorista envia posições ao Traccar usando um identificador único
 * (uniqueId) por motorista; aqui o SisTran consome essas posições. Cada motorista
 * corresponde a um "device" no Traccar. A interface do Traccar NÃO é usada.
 *
 * Tudo é resiliente: se o Traccar estiver desligado ou app.traccar.enabled=false,
 * os métodos retornam vazio/no-op em vez de lançar, para não quebrar o SisTran.
 */
@Slf4j
@Service
public class TraccarService {

    private final boolean habilitado;
    private final String baseUrl;
    private final String osmandUrl;
    private final RestTemplate restTemplate;

    public TraccarService(
            @Value("${app.traccar.enabled:false}") boolean habilitado,
            @Value("${app.traccar.base-url:http://localhost:8082}") String baseUrl,
            @Value("${app.traccar.osmand-url:http://localhost:5055}") String osmandUrl,
            @Value("${app.traccar.usuario:}") String usuario,
            @Value("${app.traccar.senha:}") String senha) {
        this.habilitado = habilitado;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.osmandUrl = osmandUrl.endsWith("/") ? osmandUrl.substring(0, osmandUrl.length() - 1) : osmandUrl;

        this.restTemplate = new RestTemplate();
        String basic = "Basic " + Base64.getEncoder()
                .encodeToString((usuario + ":" + senha).getBytes(StandardCharsets.UTF_8));
        this.restTemplate.getInterceptors().add((request, body, execution) -> {
            request.getHeaders().set(HttpHeaders.AUTHORIZATION, basic);
            request.getHeaders().setAccept(List.of(MediaType.APPLICATION_JSON));
            return execution.execute(request, body);
        });
    }

    public boolean isHabilitado() {
        return habilitado;
    }

    /** Uma posição GPS já normalizada (velocidade em km/h, tempo em UTC). */
    public record PosicaoGps(double latitude, double longitude, double velocidadeKmh, Instant momento) {}

    /**
     * Garante que existe um device no Traccar com o uniqueId dado (cria se faltar).
     * @return o id numérico do device no Traccar, ou vazio se indisponível.
     */
    public Optional<Long> garantirDevice(String uniqueId, String nome) {
        if (!habilitado || uniqueId == null || uniqueId.isBlank()) return Optional.empty();
        try {
            var existente = buscarDeviceId(uniqueId);
            if (existente.isPresent()) return existente;

            URI uri = URI.create(baseUrl + "/api/devices");
            var corpo = "{\"name\":\"" + escaparJson(nome) + "\",\"uniqueId\":\"" + escaparJson(uniqueId) + "\"}";
            var headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            var resp = restTemplate.postForObject(uri, new org.springframework.http.HttpEntity<>(corpo, headers), JsonNode.class);
            return resp != null && resp.has("id") ? Optional.of(resp.get("id").asLong()) : Optional.empty();
        } catch (Exception e) {
            log.warn("Traccar: falha ao garantir device '{}': {}", uniqueId, e.toString());
            return Optional.empty();
        }
    }

    /** Resolve o id numérico do device a partir do uniqueId. */
    public Optional<Long> buscarDeviceId(String uniqueId) {
        if (!habilitado || uniqueId == null || uniqueId.isBlank()) return Optional.empty();
        try {
            URI uri = UriComponentsBuilder.fromHttpUrl(baseUrl + "/api/devices")
                    .queryParam("uniqueId", uniqueId).build().encode().toUri();
            var corpo = restTemplate.getForObject(uri, JsonNode.class);
            if (corpo != null && corpo.isArray() && !corpo.isEmpty()) {
                return Optional.of(corpo.get(0).path("id").asLong());
            }
            return Optional.empty();
        } catch (Exception e) {
            log.warn("Traccar: falha ao buscar device '{}': {}", uniqueId, e.toString());
            return Optional.empty();
        }
    }

    /**
     * Repassa uma posição do app do motorista ao Traccar via protocolo OsmAnd
     * (porta 5055). O device precisa existir no Traccar (use garantirDevice antes).
     * Resiliente: retorna false em vez de lançar se o Traccar estiver indisponível.
     *
     * @param velocidadeKmh velocidade em km/h (convertida para nós, unidade do OsmAnd no Traccar)
     */
    public boolean enviarPosicao(String uniqueId, double lat, double lon, Instant momento,
                                 Double velocidadeKmh, Double precisaoM, Integer bateria) {
        if (!habilitado || uniqueId == null || uniqueId.isBlank()) return false;
        try {
            var builder = UriComponentsBuilder.fromHttpUrl(osmandUrl)
                    .queryParam("id", uniqueId)
                    .queryParam("lat", lat)
                    .queryParam("lon", lon)
                    .queryParam("timestamp",
                            (momento != null ? momento : Instant.now()).getEpochSecond());
            if (velocidadeKmh != null) builder.queryParam("speed", velocidadeKmh / 1.852); // km/h → nós
            if (precisaoM != null) builder.queryParam("accuracy", precisaoM);
            if (bateria != null) builder.queryParam("batt", bateria);
            restTemplate.getForObject(builder.build().encode().toUri(), String.class);
            return true;
        } catch (Exception e) {
            log.warn("Traccar: falha ao enviar posição de '{}': {}", uniqueId, e.toString());
            return false;
        }
    }

    /** Última posição conhecida do motorista (via uniqueId). */
    public Optional<PosicaoGps> ultimaPosicao(String uniqueId) {
        var deviceId = buscarDeviceId(uniqueId);
        if (deviceId.isEmpty()) return Optional.empty();
        try {
            // /api/positions sem período retorna a última posição de cada device do usuário.
            var corpo = restTemplate.getForObject(URI.create(baseUrl + "/api/positions"), JsonNode.class);
            if (corpo != null && corpo.isArray()) {
                for (JsonNode p : corpo) {
                    if (p.path("deviceId").asLong() == deviceId.get()) {
                        return Optional.of(paraPosicao(p));
                    }
                }
            }
            return Optional.empty();
        } catch (Exception e) {
            log.warn("Traccar: falha ao obter última posição de '{}': {}", uniqueId, e.toString());
            return Optional.empty();
        }
    }

    /** Rota (lista de posições) do motorista entre dois instantes. */
    public List<PosicaoGps> rota(String uniqueId, Instant de, Instant ate) {
        var deviceId = buscarDeviceId(uniqueId);
        if (deviceId.isEmpty()) return List.of();
        try {
            // Traccar não aceita frações de segundo na data — trunca para segundos
            // (ex.: "2026-08-17T12:55:26Z" em vez de "...12:55:26.556223554Z").
            URI uri = UriComponentsBuilder.fromHttpUrl(baseUrl + "/api/reports/route")
                    .queryParam("deviceId", deviceId.get())
                    .queryParam("from", de.truncatedTo(ChronoUnit.SECONDS).toString())
                    .queryParam("to", ate.truncatedTo(ChronoUnit.SECONDS).toString())
                    .build().encode().toUri();
            var corpo = restTemplate.getForObject(uri, JsonNode.class);
            var pontos = new java.util.ArrayList<PosicaoGps>();
            if (corpo != null && corpo.isArray()) {
                for (JsonNode p : corpo) pontos.add(paraPosicao(p));
            }
            return pontos;
        } catch (Exception e) {
            log.warn("Traccar: falha ao obter rota de '{}': {}", uniqueId, e.toString());
            return List.of();
        }
    }

    /** Converte a posição do Traccar (velocidade em nós, tempo ISO) para a nossa. */
    private PosicaoGps paraPosicao(JsonNode p) {
        double nos = p.path("speed").asDouble(0);          // Traccar reporta velocidade em NÓS
        double kmh = nos * 1.852;                            // 1 nó = 1,852 km/h
        String tempo = p.hasNonNull("fixTime") ? p.get("fixTime").asText()
                     : p.path("deviceTime").asText(Instant.now().toString());
        return new PosicaoGps(
                p.path("latitude").asDouble(),
                p.path("longitude").asDouble(),
                Math.round(kmh * 100.0) / 100.0,
                Instant.parse(tempo));
    }

    private static String escaparJson(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
