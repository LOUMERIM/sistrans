package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AtualizarOcorrenciaRequest;
import com.loumerim.demo.dto.request.OcorrenciaIncidenteRequest;
import com.loumerim.demo.dto.response.OcorrenciaIncidenteResponse;
import com.loumerim.demo.service.OcorrenciaIncidenteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/ocorrencias")
@RequiredArgsConstructor
public class OcorrenciaIncidenteController {

    private final OcorrenciaIncidenteService service;

    @PreAuthorize("hasAnyRole('MOTORISTA', 'SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<OcorrenciaIncidenteResponse> criar(
            Authentication authentication,
            @Valid @RequestBody OcorrenciaIncidenteRequest request) {
        var salvo = service.criar(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(OcorrenciaIncidenteResponse.from(salvo));
    }

    @PreAuthorize("hasAnyRole('MOTORISTA', 'SUPER_ADMIN')")
    @GetMapping("/minhas")
    public ResponseEntity<List<OcorrenciaIncidenteResponse>> minhas(Authentication authentication) {
        var lista = service.listarPorMotorista(authentication.getName())
            .stream().map(OcorrenciaIncidenteResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<OcorrenciaIncidenteResponse>> listar() {
        var lista = service.listarTodos().stream().map(OcorrenciaIncidenteResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/registradas/count")
    public ResponseEntity<Long> contarRegistradas() {
        return ResponseEntity.ok(service.contarRegistradas());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}")
    public ResponseEntity<OcorrenciaIncidenteResponse> atualizar(
            @PathVariable Long id, @Valid @RequestBody AtualizarOcorrenciaRequest request) {
        return ResponseEntity.ok(OcorrenciaIncidenteResponse.from(service.atualizar(id, request)));
    }
}
