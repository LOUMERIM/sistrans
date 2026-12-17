package com.loumerim.demo.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.zip.*;

/**
 * Serviço de exportação de dados do banco.
 *
 * Funcionalidades:
 * 1. exportarCsvZip() — exportação de tabelas principais para CSV compactado em ZIP
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BackupService {

    private final DataSource dataSource;

    @Value("${app.backup.dir:backups}")
    private String backupDir;

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd_HHmmss");

    /**
     * Exporta as tabelas principais para CSV e compacta em ZIP.
     * @return File do ZIP, ou null se falhar.
     */
    public File exportarCsvZip() {
        String timestamp = LocalDateTime.now().format(FMT);
        String zipName = "export_csv_" + timestamp + ".zip";
        Path backupPath = Paths.get(backupDir);

        try {
            Files.createDirectories(backupPath);
            Path zipPath = backupPath.resolve(zipName);

            String[] tabelas = {
                "veiculo", "motoristas", "tarefa_transporte", "solicitacao_viagem",
                "ocorrencia_incidente", "gasto_manutencao", "gasto_consumo",
                "usuarios", "rastreamento", "audit_log"
            };

            try (ZipOutputStream zos = new ZipOutputStream(new FileOutputStream(zipPath.toFile()))) {
                for (String tabela : tabelas) {
                    String csv = exportarTabelaCsv(tabela);
                    ZipEntry entry = new ZipEntry(tabela + ".csv");
                    zos.putNextEntry(entry);
                    zos.write(csv.getBytes("UTF-8"));
                    zos.closeEntry();
                }
            }

            log.info("Export CSV concluído: {}", zipPath);
            return zipPath.toFile();
        } catch (Exception e) {
            log.error("Erro ao exportar CSV: {}", e.getMessage(), e);
            return null;
        }
    }

    /**
     * Exporta uma tabela para CSV usando SQL COPY.
     */
    private String exportarTabelaCsv(String tabela) {
        try (var conn = dataSource.getConnection();
             var stmt = conn.createStatement()) {

            // Usa COPY do PostgreSQL para exportar
            var sql = "COPY " + tabela + " TO STDOUT WITH CSV HEADER DELIMITER ';'";
            var writer = new StringWriter();

            try (var rs = stmt.executeQuery(sql)) {
                // COPY não retorna ResultSet normal, usa pgCopy
                // Fallback: query manual
            }

            // Fallback: query SELECT * e converte para CSV
            var rs = stmt.executeQuery("SELECT * FROM " + tabela);
            var meta = rs.getMetaData();
            int colCount = meta.getColumnCount();

            // Header
            for (int i = 1; i <= colCount; i++) {
                if (i > 1) writer.write(";");
                writer.write(escapeCsv(meta.getColumnName(i)));
            }
            writer.write("\n");

            // Rows
            while (rs.next()) {
                for (int i = 1; i <= colCount; i++) {
                    if (i > 1) writer.write(";");
                    String value = rs.getString(i);
                    writer.write(value != null ? escapeCsv(value) : "");
                }
                writer.write("\n");
            }

            return writer.toString();
        } catch (Exception e) {
            log.warn("Erro ao exportar tabela {}: {}", tabela, e.getMessage());
            return "-- Erro ao exportar " + tabela + ": " + e.getMessage() + "\n";
        }
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(";") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }

    /**
     * Retorna informações sobre o backup.
     */
    public Map<String, Object> info() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("backupDir", backupDir);
        info.put("timestamp", LocalDateTime.now().toString());

        try {
            Path backupPath = Paths.get(backupDir);
            if (Files.exists(backupPath)) {
                long count = Files.list(backupPath).count();
                long size = Files.list(backupPath).mapToLong(p -> {
                    try { return Files.size(p); } catch (Exception e) { return 0; }
                }).sum();
                info.put("totalArquivos", count);
                info.put("tamanhoTotalBytes", size);
                info.put("tamanhoTotalMB", String.format("%.2f", size / 1024.0 / 1024.0));
            } else {
                info.put("totalArquivos", 0);
                info.put("mensagem", "Diretório de backup não existe ainda");
            }
        } catch (Exception e) {
            info.put("erro", e.getMessage());
        }

        return info;
    }
}
