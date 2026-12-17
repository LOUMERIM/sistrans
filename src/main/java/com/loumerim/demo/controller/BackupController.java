package com.loumerim.demo.controller;

import com.loumerim.demo.service.BackupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.util.Map;

/**
 * Endpoints de exportação de dados do banco.
 * ADMIN e SUPER_ADMIN podem executar exportações — mesmo padrão de acesso
 * usado pelos dados de viagem (TarefaTransporteController/SolicitacaoViagemController).
 */
@Slf4j
@RestController
@RequestMapping("/api/backup")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class BackupController {

    private final BackupService backupService;

    /** Exporta todas as tabelas principais para CSV — retorna arquivo .zip para download. */
    @GetMapping("/csv")
    public ResponseEntity<FileSystemResource> backupCsv() {
        File backup = backupService.exportarCsvZip();
        if (backup == null || !backup.exists()) {
            return ResponseEntity.internalServerError().build();
        }

        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + backup.getName() + "\"")
            .contentType(MediaType.APPLICATION_OCTET_STREAM)
            .contentLength(backup.length())
            .body(new FileSystemResource(backup));
    }

    /** Retorna informações sobre o último backup executado. */
    @GetMapping("/info")
    public ResponseEntity<Map<String, Object>> infoBackup() {
        return ResponseEntity.ok(backupService.info());
    }
}
