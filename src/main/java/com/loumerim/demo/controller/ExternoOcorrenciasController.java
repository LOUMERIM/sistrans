package com.loumerim.demo.controller;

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

/**
 * Ocorrências sob /api/externo — namespace dedicado ao app do motorista.
 * Reaproveita OcorrenciaIncidenteService (mesma lógica de /api/ocorrencias,
 * usado pelo admin e pelo motorista via web).
 */
@RestController
@RequestMapping("/api/externo/ocorrencias")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MOTORISTA')")
public class ExternoOcorrenciasController {

    private final OcorrenciaIncidenteService service;

    @PostMapping
    public ResponseEntity<OcorrenciaIncidenteResponse> criar(
            Authentication authentication,
            @Valid @RequestBody OcorrenciaIncidenteRequest request) {
        var salvo = service.criar(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(OcorrenciaIncidenteResponse.from(salvo));
    }

    @GetMapping("/minhas")
    public ResponseEntity<List<OcorrenciaIncidenteResponse>> minhas(Authentication authentication) {
        var lista = service.listarPorMotorista(authentication.getName())
            .stream().map(OcorrenciaIncidenteResponse::from).toList();
        return ResponseEntity.ok(lista);
    }
}
