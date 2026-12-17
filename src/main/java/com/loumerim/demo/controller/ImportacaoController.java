package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.ImportacaoRequest;
import com.loumerim.demo.dto.response.ImportacaoResponse;
import com.loumerim.demo.service.ImportacaoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Importação em lote de veículos, motoristas, manutenções e abastecimentos a partir de planilha (CSV lido pelo front). */
@RestController
@RequestMapping("/api/importacao")
@RequiredArgsConstructor
public class ImportacaoController {

    private final ImportacaoService service;

    // POST /api/importacao/veiculos | motoristas | manutencoes | combustivel — só admins.
    // Cada linha é gravada à parte: linhas com erro não impedem as demais (o corpo da resposta lista os erros).
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    @PostMapping("/{tipo}")
    public ResponseEntity<ImportacaoResponse> importar(@PathVariable String tipo,
                                                       @Valid @RequestBody ImportacaoRequest request) {
        return ResponseEntity.ok(service.importar(tipo, request.linhas()));
    }
}
