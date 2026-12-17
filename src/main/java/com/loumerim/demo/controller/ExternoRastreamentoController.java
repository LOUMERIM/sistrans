package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.PingRequest;
import com.loumerim.demo.dto.response.PingResponse;
import com.loumerim.demo.service.RastreamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Ingestão de GPS sob /api/externo — namespace dedicado ao app do motorista.
 * É o único cliente que manda ping de GPS (o app web não tem rastreamento
 * em background), então este ponto de entrada não precisa coexistir com
 * nenhum outro — mas fica em /api/externo por consistência com o resto do
 * que o mobile chama.
 */
@RestController
@RequestMapping("/api/externo/rastreamento")
@RequiredArgsConstructor
public class ExternoRastreamentoController {

    private final RastreamentoService service;

    @PreAuthorize("hasRole('MOTORISTA')")
    @PostMapping("/ping")
    public ResponseEntity<PingResponse> ping(Authentication authentication, @Valid @RequestBody PingRequest request) {
        return ResponseEntity.accepted().body(service.registrarPing(authentication.getName(), request));
    }
}
