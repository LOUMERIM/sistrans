package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.ConcluirTarefaRequest;
import com.loumerim.demo.dto.response.TarefaResponse;
import com.loumerim.demo.service.TarefaTransporteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Tarefas (viagens) sob /api/externo — namespace dedicado ao app do
 * motorista. Reaproveita TarefaTransporteService (mesma lógica de
 * /api/tarefas, usado pelo admin) — aqui só as ações que o motorista faz na
 * própria viagem, sempre com o guard de propriedade (não é o mesmo endpoint
 * de /api/tarefas: aquele também aceita ADMIN/SUPER_ADMIN, este não).
 */
@RestController
@RequestMapping("/api/externo/tarefas")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MOTORISTA')")
public class ExternoTarefasController {

    private final TarefaTransporteService service;

    @GetMapping("/minhas")
    public ResponseEntity<List<TarefaResponse>> minhas(Authentication authentication) {
        var lista = service.listarMinhas(authentication.getName())
                .stream().map(TarefaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @GetMapping("/{id}")
    public ResponseEntity<TarefaResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.buscarPorId(id)));
    }

    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @PatchMapping("/{id}/iniciar")
    public ResponseEntity<TarefaResponse> iniciar(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.iniciar(id)));
    }

    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @PatchMapping("/{id}/concluir")
    public ResponseEntity<TarefaResponse> concluir(
            @PathVariable Long id,
            @Valid @RequestBody ConcluirTarefaRequest request) {
        return ResponseEntity.ok(TarefaResponse.from(service.concluir(id, request.kmFinalOdometro(), request.kmRodada())));
    }
}
