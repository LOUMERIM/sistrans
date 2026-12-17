package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AtualizarTarefaDadosRequest;
import com.loumerim.demo.dto.request.CancelarTarefaRequest;
import com.loumerim.demo.dto.request.ConcluirTarefaRequest;
import com.loumerim.demo.dto.request.TarefaRequest;
import com.loumerim.demo.dto.response.TarefaResponse;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.service.TarefaTransporteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tarefas")
@RequiredArgsConstructor
public class TarefaTransporteController {

    private final TarefaTransporteService service;

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<TarefaResponse>> listar(
            @RequestParam(required = false) StatusTarefa status,
            @RequestParam(required = false) Long veiculoId) {
        var lista = (veiculoId != null ? service.listarPorVeiculo(veiculoId)
                   : status   != null ? service.listarPorStatus(status)
                   : service.listarTodos())
                .stream().map(TarefaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    /** Tarefas atribuídas ao motorista logado. */
    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/minhas")
    public ResponseEntity<List<TarefaResponse>> minhas(Authentication authentication) {
        var lista = service.listarMinhas(authentication.getName())
                .stream().map(TarefaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @GetMapping("/{id}")
    public ResponseEntity<TarefaResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.buscarPorId(id)));
    }

    /**
     * Cria a tarefa. O admin pode já selecionar motorista e veículo.
     * O veículo fica vinculado à tarefa (não ao motorista permanentemente).
     */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<TarefaResponse> criar(@Valid @RequestBody TarefaRequest request) {
        var tarefa = service.criar(request.toEntity(), request.motoristaId(), request.veiculoId(), request.solicitacaoId());
        return ResponseEntity.status(HttpStatus.CREATED).body(TarefaResponse.from(tarefa));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @PatchMapping("/{id}/iniciar")
    public ResponseEntity<TarefaResponse> iniciar(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.iniciar(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#id, authentication)")
    @PatchMapping("/{id}/concluir")
    public ResponseEntity<TarefaResponse> concluir(
            @PathVariable Long id,
            @Valid @RequestBody ConcluirTarefaRequest request) {
        return ResponseEntity.ok(TarefaResponse.from(service.concluir(id, request.kmFinalOdometro(), request.kmRodada())));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<TarefaResponse> cancelar(
            @PathVariable Long id,
            @Valid @RequestBody CancelarTarefaRequest request) {
        return ResponseEntity.ok(TarefaResponse.from(service.cancelar(id, request.motivo())));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/motorista")
    public ResponseEntity<TarefaResponse> atribuirMotorista(
            @PathVariable Long id,
            @RequestParam Long motoristaId) {
        return ResponseEntity.ok(TarefaResponse.from(service.atribuirMotorista(id, motoristaId)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @DeleteMapping("/{id}/motorista")
    public ResponseEntity<TarefaResponse> removerMotorista(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.removerMotorista(id)));
    }

    /** Permite ao admin selecionar/trocar o veículo de uma tarefa já criada (ex.: viagem
     *  agendada sem veículo definido na criação) — mesmo painel de "atribuir motorista". */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/veiculo")
    public ResponseEntity<TarefaResponse> atribuirVeiculo(
            @PathVariable Long id,
            @RequestParam Long veiculoId) {
        return ResponseEntity.ok(TarefaResponse.from(service.atribuirVeiculo(id, veiculoId)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @DeleteMapping("/{id}/veiculo")
    public ResponseEntity<TarefaResponse> removerVeiculo(@PathVariable Long id) {
        return ResponseEntity.ok(TarefaResponse.from(service.removerVeiculo(id)));
    }

    /** Atualiza origem/destino/tipo/data de uma tarefa (usado ao aceitar edição de solicitação). */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/atualizar-dados")
    public ResponseEntity<TarefaResponse> atualizarDados(
            @PathVariable Long id,
            @RequestBody AtualizarTarefaDadosRequest request) {
        var tarefa = service.atualizarDadosTarefa(id, request.descricaoOrigem(),
                request.descricaoDestino(), request.tipoUso(), request.dataAgendada());
        return ResponseEntity.ok(TarefaResponse.from(tarefa));
    }
}