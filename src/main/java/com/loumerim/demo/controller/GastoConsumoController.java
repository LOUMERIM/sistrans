package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.AbastecimentoRequest;
import com.loumerim.demo.dto.request.GastoConsumoRequest;
import com.loumerim.demo.dto.response.GastoConsumoResponse;
import com.loumerim.demo.model.GastoConsumo;
import com.loumerim.demo.service.GastoConsumoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * Gestão de gastos de consumo (abastecimento).
 *
 * Fluxo admin: POST/GET/DELETE normais, com veiculoId explícito, sem recibo.
 * Fluxo motorista: endpoints "/eu" usam o veículo atualmente atrelado ao motorista
 *   logado (mesmo padrão de GastoManutencaoController), com upload de foto do
 *   recibo (multipart) e geolocalização — ver GastoConsumoService.
 */
@RestController
@RequestMapping("/api/gastos/consumo")
@RequiredArgsConstructor
public class GastoConsumoController {

    private final GastoConsumoService service;

    // -------------------------------------------------------
    //  Fluxo admin (acesso total)
    // -------------------------------------------------------

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping
    public ResponseEntity<List<GastoConsumoResponse>> listar(
            @RequestParam(required = false) Long veiculoId,
            @RequestParam(required = false) Long tarefaId) {
        var lista = (veiculoId != null ? service.listarPorVeiculo(veiculoId)
                   : tarefaId != null ? service.listarPorTarefa(tarefaId)
                   : service.listarTodos())
                .stream().map(GastoConsumoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<GastoConsumoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(GastoConsumoResponse.from(service.buscarPorId(id)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<GastoConsumoResponse> registrar(
            @RequestParam Long veiculoId,
            @RequestParam(required = false) Long tarefaId,
            @Valid @ModelAttribute GastoConsumoRequest request,
            @RequestPart(value = "recibo", required = false) MultipartFile recibo) {
        var gasto = service.registrar(veiculoId, tarefaId, request, recibo);
        return ResponseEntity.status(HttpStatus.CREATED).body(GastoConsumoResponse.from(gasto));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }

    // -------------------------------------------------------
    //  Aba "Recibo de Combustível" (admin — só leitura)
    // -------------------------------------------------------

    /** Abastecimentos que têm ou já tiveram recibo (para a aba admin de Documentos). */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/recibos")
    public ResponseEntity<List<GastoConsumoResponse>> listarComRecibo() {
        var lista = service.listarComRecibo().stream().map(GastoConsumoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    /** Baixa a imagem do recibo. 404 se nunca teve recibo ou se já expirou (ver GastoConsumoService). */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/{id}/recibo")
    public ResponseEntity<byte[]> baixarRecibo(@PathVariable Long id) {
        GastoConsumo gasto = service.buscarReciboParaExibicao(id);
        MediaType tipo = gasto.getReciboContentType() != null
                ? MediaType.parseMediaType(gasto.getReciboContentType())
                : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(tipo).body(gasto.getReciboImagem());
    }

    // -------------------------------------------------------
    //  Fluxo motorista (próprio veículo, com recibo)
    // -------------------------------------------------------

    /** Lista os abastecimentos registrados pelo motorista logado. */
    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/eu")
    public ResponseEntity<List<GastoConsumoResponse>> meusAbastecimentos(Authentication authentication) {
        var lista = service.listarPeloMotorista(authentication.getName())
                .stream().map(GastoConsumoResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    /**
     * Motorista registra um abastecimento pro próprio veículo (veiculoAtual),
     * com foto do recibo opcional (multipart/form-data).
     */
    @PreAuthorize("hasRole('MOTORISTA')")
    @PostMapping(value = "/eu", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<GastoConsumoResponse> registrarPeloMotorista(
            Authentication authentication,
            @Valid @ModelAttribute AbastecimentoRequest request,
            @RequestPart(value = "recibo", required = false) MultipartFile recibo) {
        var gasto = service.registrarAbastecimentoPeloMotorista(authentication.getName(), request, recibo);
        return ResponseEntity.status(HttpStatus.CREATED).body(GastoConsumoResponse.from(gasto));
    }
}
