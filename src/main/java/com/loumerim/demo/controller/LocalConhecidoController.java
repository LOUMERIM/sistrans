package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.LocalConhecidoRequest;
import com.loumerim.demo.dto.response.LocalConhecidoResponse;
import com.loumerim.demo.service.LocalConhecidoService;
import com.loumerim.demo.service.SincronizacaoLocaisService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Locais conhecidos (unidades, postos, sede…):
 *   - GET  /api/geo/locais-conhecidos             → ativos, para os atalhos do autocomplete (admin e solicitante)
 *   - GET  /api/geo/locais-conhecidos/todos       → inclusive inativos (admin)
 *   - POST/PUT/DELETE                             → cadastro (admin)
 *   - POST /api/geo/locais-conhecidos/sincronizar → traz do sistema de agendamento (admin)
 */
@RestController
@RequestMapping("/api/geo/locais-conhecidos")
@RequiredArgsConstructor
public class LocalConhecidoController {
    private static final String ADMIN = "hasAnyRole('ADMIN', 'SUPER_ADMIN')";

    private final LocalConhecidoService service;
    private final SincronizacaoLocaisService sincronizacao;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN', 'SOLICITANTE')")
    public List<LocalConhecidoResponse> ativos() {
        return service.buscar("", 100).stream().map(a -> LocalConhecidoResponse.de(a.local())).toList();
    }

    @GetMapping("/todos")
    @PreAuthorize(ADMIN)
    public List<LocalConhecidoResponse> todos() {
        return service.listarTodos().stream().map(LocalConhecidoResponse::de).toList();
    }

    @PostMapping
    @PreAuthorize(ADMIN)
    public ResponseEntity<?> criar(@RequestBody LocalConhecidoRequest r) {
        try {
            return ResponseEntity.status(201).body(LocalConhecidoResponse.de(service.criar(r)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("erro", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize(ADMIN)
    public ResponseEntity<?> atualizar(@PathVariable Long id, @RequestBody LocalConhecidoRequest r) {
        try {
            return ResponseEntity.ok(LocalConhecidoResponse.de(service.atualizar(id, r)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("erro", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(ADMIN)
    public ResponseEntity<?> excluir(@PathVariable Long id) {
        try {
            service.excluir(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("erro", e.getMessage()));
        }
    }

    @PostMapping("/sincronizar")
    @PreAuthorize(ADMIN)
    public ResponseEntity<?> sincronizar() {
        return ResponseEntity.ok(sincronizacao.sincronizarAgora());
    }
}
