package com.loumerim.demo.controller;

import com.loumerim.demo.dto.response.EnderecoSugestaoResponse;
import com.loumerim.demo.dto.response.RotaResponse;
import com.loumerim.demo.service.GeoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Geolocalização via OpenStreetMap (sem chave de API):
 *   - GET /api/geo/enderecos?q=...      → autocomplete de endereços (Nominatim)
 *   - GET /api/geo/rota?...coordenadas  → KM esperada + ETA entre dois pontos (OSRM)
 *   O autocomplete consulta primeiro os locais conhecidos (unidades, postos, sede — ver LocalConhecidoService).
 *
 * Usado tanto pelo ADMIN (ao montar uma tarefa) quanto pelo SOLICITANTE
 * (ao pedir uma viagem), por isso os três perfis têm acesso.
 */
@RestController
@RequestMapping("/api/geo")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SOLICITANTE')")
public class GeoController {

    private final GeoService geoService;

    @GetMapping("/enderecos")
    public ResponseEntity<List<EnderecoSugestaoResponse>> buscarEnderecos(@RequestParam("q") String q) {
        var resultado = geoService.buscar(q);
        var lista = resultado.sugestoes().stream()
                .map(e -> new EnderecoSugestaoResponse(e.descricao(), e.latitude(), e.longitude(), e.origem(), e.rotulo(), e.detalhe()))
                .toList();
        var resposta = ResponseEntity.ok();
        if (resultado.mapaIndisponivel()) {
            // A tela mostra este aviso em vez de uma lista vazia sem explicação. (Cabeçalho em ASCII: sem acentos.)
            resposta.header("X-Geo-Aviso", "mapa-indisponivel").header("Access-Control-Expose-Headers", "X-Geo-Aviso");
        }
        return resposta.body(lista);
    }

    @GetMapping("/rota")
    public ResponseEntity<RotaResponse> calcularRota(
            @RequestParam double origemLat,
            @RequestParam double origemLon,
            @RequestParam double destinoLat,
            @RequestParam double destinoLon) {
        var r = geoService.calcularRota(origemLat, origemLon, destinoLat, destinoLon);
        return ResponseEntity.ok(new RotaResponse(r.kmEsperada(), r.etaMinutos()));
    }
}
