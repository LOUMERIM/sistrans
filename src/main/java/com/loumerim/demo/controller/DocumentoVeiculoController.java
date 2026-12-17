package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.DocumentoVeiculoRequest;
import com.loumerim.demo.dto.response.DocumentoVeiculoResponse;
import com.loumerim.demo.service.DocumentoVeiculoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/documentos-veiculo")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class DocumentoVeiculoController {

    private final DocumentoVeiculoService service;

    @GetMapping
    public ResponseEntity<List<DocumentoVeiculoResponse>> listar() {
        return ResponseEntity.ok(service.listarTodos().stream().map(DocumentoVeiculoResponse::from).toList());
    }

    @GetMapping("/veiculo/{veiculoId}")
    public ResponseEntity<List<DocumentoVeiculoResponse>> listarPorVeiculo(@PathVariable Long veiculoId) {
        return ResponseEntity.ok(service.listarPorVeiculo(veiculoId).stream().map(DocumentoVeiculoResponse::from).toList());
    }

    @GetMapping("/vencendo")
    public ResponseEntity<List<DocumentoVeiculoResponse>> listarVencendo(@RequestParam(defaultValue = "30") int dias) {
        return ResponseEntity.ok(service.listarVencendoEm(dias).stream().map(DocumentoVeiculoResponse::from).toList());
    }

    @PostMapping
    public ResponseEntity<DocumentoVeiculoResponse> criar(@Valid @RequestBody DocumentoVeiculoRequest request) {
        var salvo = service.criar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(DocumentoVeiculoResponse.from(salvo));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DocumentoVeiculoResponse> atualizar(@PathVariable Long id, @Valid @RequestBody DocumentoVeiculoRequest request) {
        return ResponseEntity.ok(DocumentoVeiculoResponse.from(service.atualizar(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Long id) {
        service.deletar(id);
        return ResponseEntity.noContent().build();
    }
}