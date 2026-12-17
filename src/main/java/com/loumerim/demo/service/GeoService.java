package com.loumerim.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Geolocalização baseada em OpenStreetMap, sem chave de API:
 *   - Nominatim  → busca/geocodificação de endereços (autocomplete).
 *   - OSRM       → cálculo de rota (KM esperada e ETA) entre dois pontos.
 *
 * As chamadas passam pelo backend (e não direto do navegador) para respeitar a
 * política de uso do Nominatim (User-Agent identificável) e permitir trocar,
 * no futuro, os servidores públicos por instâncias próprias — basta ajustar
 * app.nominatim.base-url / app.osrm.base-url no application.properties.
 */
@Slf4j
@Service
public class GeoService {

    private final RestTemplate restTemplate;
    private final String nominatimBaseUrl;
    private final String countryCodes;
    private final String osrmBaseUrl;
    private final String viewbox;
    private final LocalConhecidoService locaisConhecidos;

    /** Cache curto das buscas ao mapa público: o mesmo texto digitado de novo não precisa de nova chamada (nem estoura o limite do Nominatim). */
    private record Guardado(List<EnderecoSugestao> valor, long venceEm) {}
    private static final long VALIDADE_CACHE_MS = 10 * 60_000L;
    private static final long PAUSA_APOS_FALHA_MS = 30_000L;
    private static final int MAXIMO_CACHE = 300;
    private final Map<String, Guardado> cacheBusca = new ConcurrentHashMap<>();
    private volatile long pausadoAte = 0;

    public GeoService(
            @Value("${app.nominatim.base-url:https://nominatim.openstreetmap.org}") String nominatimBaseUrl,
            @Value("${app.nominatim.user-agent:SisTran/1.0}") String nominatimUserAgent,
            @Value("${app.nominatim.country-codes:br}") String countryCodes,
            @Value("${app.osrm.base-url:https://router.project-osrm.org}") String osrmBaseUrl,
            @Value("${app.nominatim.viewbox:}") String viewbox,
            LocalConhecidoService locaisConhecidos) {
        this.nominatimBaseUrl = nominatimBaseUrl;
        this.countryCodes = countryCodes;
        this.osrmBaseUrl = osrmBaseUrl;
        this.viewbox = viewbox;
        this.locaisConhecidos = locaisConhecidos;

        this.restTemplate = new RestTemplate();
        // O Nominatim BLOQUEIA (403) requisições com o User-Agent padrão do Java.
        // Um interceptor garante o User-Agent identificável em TODA requisição.
        this.restTemplate.getInterceptors().add((request, body, execution) -> {
            request.getHeaders().set(HttpHeaders.USER_AGENT, nominatimUserAgent);
            return execution.execute(request, body);
        });
    }

    /**
     * Um endereço sugerido pela busca, já com coordenadas para o cálculo de rota.
     * {@code origem}: LOCAL_CONHECIDO (cadastro próprio) ou ENDERECO (mapa público).
     * {@code descricao} é o texto que vira origem/destino; {@code rotulo}/{@code detalhe} são o que a lista exibe.
     */
    public record EnderecoSugestao(String descricao, double latitude, double longitude, String origem, String rotulo, String detalhe) {}

    /** Sugestões e a indicação de que o mapa público não respondeu (para a tela avisar, em vez de mostrar lista vazia sem explicação). */
    public record ResultadoBusca(List<EnderecoSugestao> sugestoes, boolean mapaIndisponivel) {}

    /** Resultado do cálculo de rota (nulos quando não foi possível calcular). */
    public record RotaCalculo(BigDecimal kmEsperada, Integer etaMinutos) {}

    /** Compatível com quem só quer a lista. */
    public List<EnderecoSugestao> buscarEnderecos(String consulta) {
        return buscar(consulta).sugestoes();
    }

    /**
     * Autocomplete de endereço. Primeiro os locais conhecidos (unidades, postos, sede… — sempre no lugar certo), depois o
     * mapa público, priorizando a região configurada ({@code app.nominatim.viewbox}); só se a região não render o bastante
     * a busca se abre para o país todo.
     * Nunca lança: se o mapa público falhar, ainda devolve os locais conhecidos e marca {@code mapaIndisponivel}.
     */
    public ResultadoBusca buscar(String consulta) {
        // SEC-17: limita o tamanho da consulta (o destino é fixo por config, mas evita abuso/entrada anômala).
        if (consulta != null && consulta.length() > 200) {
            return new ResultadoBusca(List.of(), false);
        }
        List<EnderecoSugestao> saida = new ArrayList<>();
        boolean semTexto = consulta == null || consulta.isBlank();
        for (var achado : locaisConhecidos.buscar(consulta, semTexto ? 12 : 5)) {
            var l = achado.local();
            String curto = LocalConhecidoService.enderecoCurto(l.getEndereco());
            String detalhe = (curto.isEmpty() ? (l.getMunicipio() != null ? l.getMunicipio() : "") : curto)
                    + (l.getPrecisao() != null && !"EXATA".equals(l.getPrecisao()) ? " · local aproximado" : "");
            String descricao = l.getNome() + (curto.isEmpty() ? "" : " · " + curto);
            saida.add(new EnderecoSugestao(truncar(descricao), l.getLatitude().doubleValue(), l.getLongitude().doubleValue(),
                    "LOCAL_CONHECIDO", l.getNome(), detalhe));
        }
        if (consulta == null || consulta.isBlank() || consulta.trim().length() < 3) {
            return new ResultadoBusca(saida, false);
        }

        boolean indisponivel = false;
        try {
            // O país inteiro só entra quando nada da região foi achado e o texto não fala de unidade/sede.
            boolean permitirBrasil = saida.isEmpty() && !LocalConhecidoService.pareceLocalInterno(consulta);
            for (EnderecoSugestao e : buscarNoMapa(consulta.trim(), permitirBrasil)) {
                boolean repetido = saida.stream().anyMatch(x -> Math.abs(x.latitude() - e.latitude()) < 0.0015 && Math.abs(x.longitude() - e.longitude()) < 0.0015
                        && "LOCAL_CONHECIDO".equals(x.origem()));
                if (!repetido && saida.stream().noneMatch(x -> x.descricao().equals(e.descricao()))) {
                    saida.add(e);
                }
                if (saida.size() >= 8) {
                    break;
                }
            }
        } catch (Exception e) {
            indisponivel = true;
            pausadoAte = System.currentTimeMillis() + PAUSA_APOS_FALHA_MS;
            log.warn("Falha na busca de endereços (Nominatim): {}", e.toString());
        }
        return new ResultadoBusca(saida, indisponivel);
    }

    /** Mapa público: região configurada primeiro; se vier pouco, completa com o resto do país. Lança em caso de falha do serviço. */
    private List<EnderecoSugestao> buscarNoMapa(String consulta, boolean permitirBrasil) {
        String chave = (permitirBrasil ? "pais:" : "regiao:") + consulta.toLowerCase(Locale.ROOT);
        long agora = System.currentTimeMillis();
        Guardado g = cacheBusca.get(chave);
        if (g != null && g.venceEm() > agora) {
            return g.valor();
        }
        if (agora < pausadoAte) {
            throw new IllegalStateException("busca pausada após falha recente");
        }
        List<EnderecoSugestao> lista = new ArrayList<>(consultarNominatim(consulta, true, 6));
        if (permitirBrasil && lista.size() < 3) {
            for (EnderecoSugestao e : consultarNominatim(consulta, false, 5)) {
                if (lista.stream().noneMatch(x -> x.descricao().equals(e.descricao()))) {
                    lista.add(e);
                }
            }
        }
        if (cacheBusca.size() >= MAXIMO_CACHE) {
            cacheBusca.clear();
        }
        cacheBusca.put(chave, new Guardado(List.copyOf(lista), agora + VALIDADE_CACHE_MS));
        return lista;
    }

    private List<EnderecoSugestao> consultarNominatim(String consulta, boolean soRegiao, int limite) {
        // IMPORTANTE: passamos um java.net.URI já codificado (.build().encode().toUri()).
        // Se passássemos uma String, o RestTemplate re-codificaria o '%' (ex.: o
        // espaço "%20" viraria "%2520"), fazendo o Nominatim procurar o texto
        // literal e devolver zero resultados.
        UriComponentsBuilder b = UriComponentsBuilder.fromHttpUrl(nominatimBaseUrl + "/search")
                .queryParam("q", consulta)
                .queryParam("format", "jsonv2")
                .queryParam("addressdetails", 1)
                .queryParam("limit", limite)
                .queryParam("countrycodes", countryCodes);
        if (soRegiao && viewbox != null && !viewbox.isBlank()) {
            b.queryParam("viewbox", viewbox).queryParam("bounded", 1);
        }
        URI uri = b.build().encode().toUri();
        var corpo = restTemplate.getForObject(uri, JsonNode.class);
        var sugestoes = new ArrayList<EnderecoSugestao>();
        if (corpo != null && corpo.isArray()) {
            for (JsonNode item : corpo) {
                String completo = item.path("display_name").asText();
                var rotuloEDetalhe = rotular(item, completo);
                sugestoes.add(new EnderecoSugestao(truncar(completo), item.path("lat").asDouble(), item.path("lon").asDouble(),
                        "ENDERECO", rotuloEDetalhe[0], rotuloEDetalhe[1]));
            }
        }
        return sugestoes;
    }

    /** Rótulo curto ("Av. das Flores") e detalhe ("Centro, Campinas") em vez do display_name inteiro. */
    private static String[] rotular(JsonNode item, String completo) {
        JsonNode a = item.path("address");
        String nome = item.path("name").asText("");
        String via = primeiro(a, "road", "pedestrian", "footway", "path", "residential");
        String rotulo = !nome.isBlank() ? nome : (via.isBlank() ? "" : via + (a.path("house_number").asText("").isBlank() ? "" : ", " + a.path("house_number").asText()));
        List<String> detalhe = new ArrayList<>();
        if (!nome.isBlank() && !via.isBlank()) detalhe.add(via);
        String bairro = primeiro(a, "suburb", "neighbourhood", "quarter", "city_district");
        String cidade = primeiro(a, "city", "town", "village", "municipality", "county");
        String uf = a.path("state").asText("");
        if (!bairro.isBlank()) detalhe.add(bairro);
        if (!cidade.isBlank()) detalhe.add(cidade);
        if (!uf.isBlank()) detalhe.add(uf);
        if (rotulo.isBlank()) {
            String[] partes = completo.split(", ");
            rotulo = partes.length > 0 ? partes[0] : completo;
        }
        return new String[] { rotulo, String.join(", ", detalhe) };
    }

    private static String primeiro(JsonNode a, String... campos) {
        for (String c : campos) {
            String v = a.path(c).asText("");
            if (!v.isBlank()) return v;
        }
        return "";
    }

    /** O texto vira origem/destino (coluna de 255 caracteres): nunca passa disso. */
    private static String truncar(String texto) {
        return texto == null || texto.length() <= 250 ? texto : texto.substring(0, 250);
    }

    /**
     * Reverse-geocoding: converte lat/lon num endereço legível (ex.: pro "local"
     * de um abastecimento). Best-effort — nunca lança, retorna null se falhar
     * (Nominatim fora do ar, coordenada sem endereço conhecido, etc.).
     */
    public String reverseGeocode(double lat, double lon) {
        URI uri = UriComponentsBuilder.fromHttpUrl(nominatimBaseUrl + "/reverse")
                .queryParam("lat", lat)
                .queryParam("lon", lon)
                .queryParam("format", "jsonv2")
                .build()
                .encode()
                .toUri();

        try {
            var corpo = restTemplate.getForObject(uri, JsonNode.class);
            if (corpo == null || corpo.has("error")) {
                return null;
            }
            String nome = corpo.path("display_name").asText(null);
            return (nome == null || nome.isBlank()) ? null : nome;
        } catch (Exception e) {
            log.warn("Falha no reverse-geocode (Nominatim): {}", e.toString());
            return null;
        }
    }

    /**
     * Calcula a rota de carro entre origem e destino via OSRM.
     * @return KM esperada e ETA em minutos; nulos se não conseguir calcular.
     */
    public RotaCalculo calcularRota(double origemLat, double origemLon,
                                    double destinoLat, double destinoLon) {
        // OSRM recebe as coordenadas no formato lon,lat (nesta ordem).
        String coordenadas = origemLon + "," + origemLat + ";" + destinoLon + "," + destinoLat;

        URI uri = UriComponentsBuilder
                .fromHttpUrl(osrmBaseUrl + "/route/v1/driving/" + coordenadas)
                .queryParam("overview", "false")
                .build()
                .encode()
                .toUri();

        try {
            var corpo = restTemplate.getForObject(uri, JsonNode.class);
            if (corpo == null || !"Ok".equals(corpo.path("code").asText())) {
                return new RotaCalculo(null, null);
            }

            JsonNode rotas = corpo.path("routes");
            if (!rotas.isArray() || rotas.isEmpty()) {
                return new RotaCalculo(null, null);
            }

            JsonNode rota = rotas.get(0);
            double metros = rota.path("distance").asDouble();
            double segundos = rota.path("duration").asDouble();

            BigDecimal km = BigDecimal.valueOf(metros / 1000.0).setScale(2, RoundingMode.HALF_UP);
            int minutos = (int) Math.round(segundos / 60.0);
            return new RotaCalculo(km, minutos);
        } catch (Exception e) {
            log.warn("Falha no cálculo de rota (OSRM): {}", e.getMessage());
            return new RotaCalculo(null, null);
        }
    }
}
