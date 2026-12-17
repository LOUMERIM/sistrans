package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AtualizarMeusDadosRequest;
import com.loumerim.demo.dto.request.DefinirSenhaMotoristaRequest;
import com.loumerim.demo.dto.request.MotoristaRequest;
import com.loumerim.demo.dto.response.MotoristaResponse;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.service.MotoristasService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/motoristas")
@RequiredArgsConstructor
public class MotoristasController {

    private final MotoristasService service;

    /**
     * SEC-11 (LGPD art. 18): o motorista consulta os PRÓPRIOS dados pessoais
     * (acesso/portabilidade). Não expõe a senha (o MotoristaResponse não a inclui).
     */
    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/meus-dados")
    public ResponseEntity<MotoristaResponse> meusDados(Authentication authentication) {
        return ResponseEntity.ok(
                MotoristaResponse.from(service.buscarPorEmail(authentication.getName())));
    }

    /** SEC-11 (LGPD art. 18): o motorista corrige os próprios dados de contato. */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PatchMapping("/meus-dados")
    public ResponseEntity<MotoristaResponse> corrigirMeusDados(
            Authentication authentication,
            @Valid @RequestBody AtualizarMeusDadosRequest request) {
        return ResponseEntity.ok(
                MotoristaResponse.from(service.atualizarMeusDados(authentication.getName(), request)));
    }

    /**
     * SEC-11 (LGPD art. 16/18): anonimiza os dados pessoais do motorista,
     * preservando o histórico operacional. Ação do controlador/DPO.
     */
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @PostMapping("/{id}/anonimizar")
    public ResponseEntity<Void> anonimizar(@PathVariable Long id) {
        service.anonimizar(id);
        return ResponseEntity.noContent().build();
    }

    // GET /api/motoristas
    // GET /api/motoristas?status=DISPONIVEL
    @GetMapping
    public ResponseEntity<List<MotoristaResponse>> listar(
            @RequestParam(required = false) StatusMotorista status) {
        var lista = (status != null ? service.listarPorStatus(status) : service.listarTodos())
                .stream().map(MotoristaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // GET /api/motoristas/1
    @GetMapping("/{id}")
    public ResponseEntity<MotoristaResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(MotoristaResponse.from(service.buscarPorId(id)));
    }

    // GET /api/motoristas/disponiveis — apenas os que podem ser alocados agora
    @GetMapping("/disponiveis")
    public ResponseEntity<List<MotoristaResponse>> listarDisponiveis() {
        var lista = service.listarDisponiveisParaAlocar()
                .stream().map(MotoristaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // GET /api/motoristas/contratos/vigentes
    @GetMapping("/contratos/vigentes")
    public ResponseEntity<List<MotoristaResponse>> contratosVigentes() {
        var lista = service.listarContratosVigentes()
                .stream().map(MotoristaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // GET /api/motoristas/contratos/vencidos
    @GetMapping("/contratos/vencidos")
    public ResponseEntity<List<MotoristaResponse>> contratosVencidos() {
        var lista = service.listarContratosVencidos()
                .stream().map(MotoristaResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    // POST /api/motoristas
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PostMapping
    public ResponseEntity<MotoristaResponse> criar(@Valid @RequestBody MotoristaRequest request) {
        var salvo = service.salvar(request.toEntity());
        return ResponseEntity.status(HttpStatus.CREATED).body(MotoristaResponse.from(salvo));
    }

    // PUT /api/motoristas/1
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<MotoristaResponse> atualizar(
            @PathVariable Long id,
            @Valid @RequestBody MotoristaRequest request) {
        var atualizado = service.atualizar(id, request.toEntity());
        return ResponseEntity.ok(MotoristaResponse.from(atualizado));
    }

    // PATCH /api/motoristas/1/inativar
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/inativar")
    public ResponseEntity<MotoristaResponse> inativar(@PathVariable Long id) {
        return ResponseEntity.ok(MotoristaResponse.from(service.inativar(id)));
    }
    // PATCH /api/motoristas/1/ativar
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/ativar")
    public ResponseEntity<MotoristaResponse> ativar(@PathVariable Long id) {
        return ResponseEntity.ok(MotoristaResponse.from(service.ativar(id)));
    }

    // PATCH /api/motoristas/1/senha — define/redefine a senha de acesso do motorista ao painel dele
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/senha")
    public ResponseEntity<Void> definirSenha(
            @PathVariable Long id,
            @Valid @RequestBody DefinirSenhaMotoristaRequest request) {
        service.definirSenha(id, request.senha());
        return ResponseEntity.noContent().build();
    }

    // PATCH /api/motoristas/1/veiculo?veiculoId=2 — atrela um veículo ao motorista
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PatchMapping("/{id}/veiculo")
    public ResponseEntity<MotoristaResponse> atrelarVeiculo(
            @PathVariable Long id,
            @RequestParam Long veiculoId) {
        return ResponseEntity.ok(MotoristaResponse.from(service.atrelarVeiculo(id, veiculoId)));
    }
 
    // DELETE /api/motoristas/1/veiculo — remove o veículo atrelado ao motorista
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @DeleteMapping("/{id}/veiculo")
    public ResponseEntity<MotoristaResponse> desatrelarVeiculo(@PathVariable Long id) {
        return ResponseEntity.ok(MotoristaResponse.from(service.desatrelarVeiculo(id)));
    }

    // DELETE /api/motoristas/1
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
