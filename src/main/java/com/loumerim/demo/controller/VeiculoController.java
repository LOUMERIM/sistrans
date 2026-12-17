package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.VeiculoRequest;
import com.loumerim.demo.dto.response.VeiculoResponse;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.service.VeiculoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/veiculos")
@RequiredArgsConstructor
public class VeiculoController {

    private final VeiculoService service;

    // GET /api/veiculos — frota inteira, só admins
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<VeiculoResponse>> listar(
            @RequestParam(required = false) StatusVeiculo status) {
        var lista = (status != null ? service.listarPorStatus(status) : service.listarTodos())
                .stream().map(VeiculoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // GET /api/veiculos/1 — admin vê qualquer um; motorista só o veículo atrelado a ele
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') or @veiculoaccessguard.ehDoMotorista(#id, authentication)")
    @GetMapping("/{id}")
    public ResponseEntity<VeiculoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(VeiculoResponse.from(service.buscarPorId(id)));
    }

    // POST /api/veiculos — só admins
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<VeiculoResponse> criar(@Valid @RequestBody VeiculoRequest request) {
        var salvo = service.salvar(request.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED).body(VeiculoResponse.from(salvo));
    }

    // PUT /api/veiculos/1 — só admins
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<VeiculoResponse> atualizar(
            @PathVariable Long id, @Valid @RequestBody VeiculoRequest request) {
        return ResponseEntity.ok(VeiculoResponse.from(service.atualizar(id, request.toEntity())));
    }

    // DELETE /api/veiculos/1 — só admins
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }

    // PATCH /api/veiculos/1/manutencao — só admins 
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/manutencao")
    public ResponseEntity<VeiculoResponse> enviarParaManutencao(@PathVariable Long id) {
        return ResponseEntity.ok(VeiculoResponse.from(service.enviarParaManutencao(id)));
    }

    // PATCH /api/veiculos/1/disponivel — só admins
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/disponivel")
    public ResponseEntity<VeiculoResponse> marcarDisponivel(@PathVariable Long id) {
        return ResponseEntity.ok(VeiculoResponse.from(service.marcarDisponivel(id)));
    }
}