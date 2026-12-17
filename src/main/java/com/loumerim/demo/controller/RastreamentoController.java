package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AssociarRastreadorRequest;
import com.loumerim.demo.dto.request.PingRequest;
import com.loumerim.demo.dto.response.PingResponse;
import com.loumerim.demo.dto.response.PosicaoResponse;
import com.loumerim.demo.service.RastreamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Rastreamento de VIAGENS (tarefas), apoiado no Traccar.
 *
 * Autorização: ADMIN/SUPER_ADMIN veem qualquer viagem; o MOTORISTA só a viagem
 * dele (via @tarefaaccessguard). A associação de device é só do admin.
 */
@RestController
@RequestMapping("/api/rastreamento")
@RequiredArgsConstructor
public class RastreamentoController {

    private final RastreamentoService service;

    /**
     * Ingestão de GPS do APP do motorista. O motorista é resolvido pelo token;
     * o backend repassa a posição ao Traccar (auto-provisiona o device no 1º ping).
     * Responde 202 (aceito) mesmo se o Traccar estiver fora — é resiliente.
     */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PostMapping("/ping")
    public ResponseEntity<PingResponse> ping(Authentication authentication,
                                     @Valid @RequestBody PingRequest request) {
        return ResponseEntity.accepted().body(service.registrarPing(authentication.getName(), request));
    }

    /** Posição atual (ao vivo) do motorista da viagem. 404 se ainda não há posição. */
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/viagem/{tarefaId}/atual")
    public ResponseEntity<PosicaoResponse> posicaoAtual(@PathVariable Long tarefaId) {
        return service.posicaoAtualDaViagem(tarefaId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /** Rota da viagem (ao vivo se em andamento; do banco se concluída). */
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/viagem/{tarefaId}/rota")
    public ResponseEntity<List<PosicaoResponse>> rota(@PathVariable Long tarefaId) {
        return ResponseEntity.ok(service.rotaDaViagem(tarefaId));
    }

    /** Associa (ou troca) o device de rastreamento do motorista e registra no Traccar. */
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PutMapping("/motorista/{motoristaId}/device")
    public ResponseEntity<Void> associarRastreador(
            @PathVariable Long motoristaId,
            @Valid @RequestBody AssociarRastreadorRequest request) {
        service.associarRastreador(motoristaId, request.uniqueId());
        return ResponseEntity.noContent().build();
    }
}
