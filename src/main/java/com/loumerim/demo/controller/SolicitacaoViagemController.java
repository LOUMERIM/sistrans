package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.RecusarSolicitacaoRequest;
import com.loumerim.demo.dto.request.SolicitacaoViagemRequest;
import com.loumerim.demo.dto.response.SolicitacaoViagemResponse;
import com.loumerim.demo.model.enums.StatusSolicitacao;
import com.loumerim.demo.service.SolicitacaoViagemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/solicitacoes")
@RequiredArgsConstructor
public class SolicitacaoViagemController {

    private final SolicitacaoViagemService service;

    // -------------------------------------------------------
    //  Endpoints do SOLICITANTE
    // -------------------------------------------------------

    // SOLICITANTE, ADMIN e SUPER_ADMIN podem solicitar — só USUARIO_COMUM não
    // pode (ver RoleUsuario.podeSolicitarViagem() e o check em
    // SolicitacaoViagemService.criar/editar, que é quem de fato aplica a regra).
    @PreAuthorize("hasAnyRole('SOLICITANTE', 'ADMIN', 'SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<SolicitacaoViagemResponse> criar(
            Authentication authentication,
            @Valid @RequestBody SolicitacaoViagemRequest request) {
        var salvo = service.criar(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(SolicitacaoViagemResponse.from(salvo));
    }

    @PreAuthorize("hasAnyRole('SOLICITANTE', 'ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/minhas")
    public ResponseEntity<List<SolicitacaoViagemResponse>> minhas(Authentication authentication) {
        var lista = service.listarMinhas(authentication.getName())
                .stream().map(SolicitacaoViagemResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // -------------------------------------------------------
    //  Endpoints do ADMIN
    // -------------------------------------------------------

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<SolicitacaoViagemResponse>> listar(
            @RequestParam(required = false) StatusSolicitacao status) {
        var lista = (status != null ? service.listarPorStatus(status) : service.listarTodos())
                .stream().map(SolicitacaoViagemResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/pendentes/count")
    public ResponseEntity<Long> contarPendentes() {
        return ResponseEntity.ok(service.contarPendentes());
    }

    /** Conta solicitações já avaliadas (ACEITA + RECUSADA) — usada no dashboard admin. */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/concluidas/count")
    public ResponseEntity<Long> contarConcluidas() {
        return ResponseEntity.ok(service.contarConcluidas());
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<SolicitacaoViagemResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(service.buscarPorId(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/aceitar")
    public ResponseEntity<SolicitacaoViagemResponse> aceitar(@PathVariable Long id) {
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(service.aceitar(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/recusar")
    public ResponseEntity<SolicitacaoViagemResponse> recusar(
            @PathVariable Long id,
            @Valid @RequestBody RecusarSolicitacaoRequest request) {
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(service.recusar(id, request.comentario())));
    }

    @PreAuthorize("hasAnyRole('SOLICITANTE', 'ADMIN', 'SUPER_ADMIN')")
    @PutMapping("/{id}/editar")
    public ResponseEntity<SolicitacaoViagemResponse> editar(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody SolicitacaoViagemRequest request) {
        var salvo = service.editar(authentication.getName(), id, request);
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(salvo));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/aceitar-edicao")
    public ResponseEntity<SolicitacaoViagemResponse> aceitarEdicao(@PathVariable Long id) {
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(service.aceitarEdicao(id)));
    }

    /** Vincula uma viagem recém-criada a uma solicitação aceita. */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/{id}/vincular-tarefa/{tarefaId}")
    public ResponseEntity<SolicitacaoViagemResponse> vincularTarefa(
            @PathVariable Long id,
            @PathVariable Long tarefaId) {
        return ResponseEntity.ok(SolicitacaoViagemResponse.from(service.vincularTarefaPorId(id, tarefaId)));
    }
}
