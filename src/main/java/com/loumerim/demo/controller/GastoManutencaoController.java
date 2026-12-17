package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.GastoManutencaoRequest;
import com.loumerim.demo.dto.response.GastoManutencaoResponse;
import com.loumerim.demo.service.GastoManutencaoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Gestão de manutenções.
 *
 * Fluxo admin: POST/GET/DELETE normais, com veiculoId explícito.
 * Fluxo motorista: endpoints "/eu" usam o veículo atualmente atrelado ao motorista logado,
 *   sem expor o veiculoId. O motorista só pode registrar manutenções para o próprio veículo.
 */
@RestController
@RequestMapping("/api/gastos/manutencao")
@RequiredArgsConstructor
public class GastoManutencaoController {

    private final GastoManutencaoService service;

    // -------------------------------------------------------
    //  Fluxo admin (acesso total)
    // -------------------------------------------------------

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<GastoManutencaoResponse>> listar(
            @RequestParam(required = false) Long veiculoId) {
        var lista = (veiculoId != null ? service.listarPorVeiculo(veiculoId) : service.listarTodos())
                .stream().map(GastoManutencaoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<GastoManutencaoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(GastoManutencaoResponse.from(service.buscarPorId(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<GastoManutencaoResponse> registrar(
            @RequestParam Long veiculoId,
            @Valid @RequestBody GastoManutencaoRequest request) {
        var gasto = service.registrar(veiculoId, request.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED).body(GastoManutencaoResponse.from(gasto));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }

    // -------------------------------------------------------
    //  Fluxo motorista (próprio veículo)
    // -------------------------------------------------------

    /** Lista as manutenções do veículo atualmente atrelado ao motorista logado. */
    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/eu")
    public ResponseEntity<List<GastoManutencaoResponse>> minhasManutencoes(Authentication authentication) {
        var lista = service.listarPeloMotorista(authentication.getName())
                .stream().map(GastoManutencaoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    /**
     * Motorista registra uma manutenção para o próprio veículo.
     * O veiculoId não é informado no request — o backend usa o veículo atrelado ao motorista.
     */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PostMapping("/eu")
    public ResponseEntity<GastoManutencaoResponse> registrarPeloMotorista(
            Authentication authentication,
            @Valid @RequestBody GastoManutencaoRequest request) {
        var gasto = service.registrarPeloMotorista(authentication.getName(), request.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED).body(GastoManutencaoResponse.from(gasto));
    }
}
