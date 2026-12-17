package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.GastoConsumoRequest;
import com.loumerim.demo.dto.request.GastoManutencaoRequest;
import com.loumerim.demo.dto.request.ImportacaoRequest;
import com.loumerim.demo.dto.request.MotoristaRequest;
import com.loumerim.demo.dto.request.VeiculoRequest;
import com.loumerim.demo.dto.response.ImportacaoResponse;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.enums.CategoriaCNH;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.Tipocontrato;
import com.loumerim.demo.model.enums.TipoManutencao;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.repository.VeiculoRepository;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Importação em lote (veículos, motoristas, manutenções e abastecimentos).
 *
 * <p>Reaproveita exatamente os serviços e as validações do cadastro manual: cada linha vira o mesmo {@code *Request}
 * da tela, passa pelo Bean Validation e é gravada pelo mesmo serviço. Cada linha é gravada em sua própria transação
 * (este serviço não é transacional), então uma linha com erro não derruba as outras.
 *
 * <p>Manutenções importadas NÃO mudam o status do veículo (é histórico). Motoristas importados ficam sem senha: ela é
 * definida por eles no primeiro acesso.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ImportacaoService {

    private final VeiculoService veiculoService;
    private final MotoristasService motoristasService;
    private final GastoManutencaoService manutencaoService;
    private final GastoConsumoService consumoService;
    private final VeiculoRepository veiculoRepository;
    private final Validator validator;

    /** Colunas obrigatórias de cada tipo (as opcionais podem faltar no arquivo). */
    static final Map<String, List<String>> COLUNAS_OBRIGATORIAS = Map.of(
            "veiculos", List.of("placa", "modelo", "marca", "tipo_uso", "capacidade"),
            "motoristas", List.of("nome", "cnh", "categoria_cnh", "validade_cnh", "email", "tipo_contrato", "data_inicio_contrato"),
            "manutencoes", List.of("placa_veiculo", "tipo_manutencao", "descricao", "valor_total"),
            "combustivel", List.of("placa_veiculo", "tipo_combustivel", "litros_kwh"));

    private static final DateTimeFormatter DATA_BR = DateTimeFormatter.ofPattern("d/M/uuuu");

    public ImportacaoResponse importar(String tipo, List<ImportacaoRequest.Linha> linhas) {
        String chave = tipo == null ? "" : tipo.toLowerCase(Locale.ROOT);
        List<String> obrigatorias = COLUNAS_OBRIGATORIAS.get(chave);
        if (obrigatorias == null) {
            throw new IllegalArgumentException("Tipo de importação desconhecido: " + tipo
                    + ". Use veiculos, motoristas, manutencoes ou combustivel.");
        }
        if (linhas == null || linhas.isEmpty()) {
            throw new IllegalArgumentException("O arquivo não tem nenhuma linha de dados.");
        }
        exigirColunas(linhas.get(0), obrigatorias);

        List<ImportacaoResponse.Erro> erros = new ArrayList<>();
        int importados = 0;
        for (ImportacaoRequest.Linha l : linhas) {
            Valores v = new Valores(l.valores());
            try {
                gravar(chave, v);
                importados++;
            } catch (IllegalArgumentException | IllegalStateException | RecursoNaoEncontradoException e) {
                erros.add(new ImportacaoResponse.Erro(l.numero(), e.getMessage()));
            } catch (DataIntegrityViolationException e) {
                erros.add(new ImportacaoResponse.Erro(l.numero(), "Os dados conflitam com um registro já existente."));
            } catch (RuntimeException e) {
                log.error("Importação {}: erro inesperado na linha {}", chave, l.numero(), e);
                erros.add(new ImportacaoResponse.Erro(l.numero(), "Erro inesperado ao gravar esta linha."));
            }
        }
        return new ImportacaoResponse(chave, linhas.size(), importados, erros);
    }

    private void exigirColunas(ImportacaoRequest.Linha primeira, List<String> obrigatorias) {
        Map<String, String> presentes = primeira.valores() == null ? Map.of() : primeira.valores();
        List<String> faltam = obrigatorias.stream().filter(c -> !presentes.containsKey(c)).toList();
        if (!faltam.isEmpty()) {
            throw new IllegalArgumentException("O arquivo não tem a(s) coluna(s) obrigatória(s): "
                    + String.join(", ", faltam) + ". Confira o cabeçalho (primeira linha).");
        }
    }

    private void gravar(String tipo, Valores v) {
        switch (tipo) {
            case "veiculos" -> {
                var req = new VeiculoRequest(v.texto("placa"), v.texto("modelo"), v.texto("marca"),
                        v.inteiro("ano_fabricacao"), v.enumeracao("tipo_uso", TipoUso.class), v.decimal("capacidade"),
                        v.enumeracao("status", StatusVeiculo.class), v.decimal("quilometragem_atual"));
                validar(req);
                veiculoService.salvar(req.toEntity());
            }
            case "motoristas" -> {
                var req = new MotoristaRequest(v.texto("nome"), v.texto("cnh"), v.enumeracao("categoria_cnh", CategoriaCNH.class),
                        v.data("validade_cnh"), v.texto("telefone"), v.texto("email"),
                        v.enumeracao("tipo_contrato", Tipocontrato.class), v.data("data_inicio_contrato"),
                        v.data("data_fim_contrato"), v.texto("observacoes"));
                validar(req);
                motoristasService.salvar(req.toEntity());
            }
            case "manutencoes" -> {
                var req = new GastoManutencaoRequest(v.data("data_manutencao"), v.enumeracao("tipo_manutencao", TipoManutencao.class),
                        v.texto("descricao"), v.decimal("valor_total"), v.texto("oficina"), v.decimal("km_na_manutencao"));
                validar(req);
                manutencaoService.registrarHistorico(veiculoPorPlaca(v.texto("placa_veiculo")), req.toEntity());
            }
            case "combustivel" -> {
                var req = new GastoConsumoRequest(v.texto("tipo_combustivel"), v.decimal("litros_kwh"), v.decimal("valor_unitario"),
                        v.decimal("valor_total"), v.texto("posto_local"), v.dataHora("data_abastecimento"));
                validar(req);
                consumoService.registrar(veiculoPorPlaca(v.texto("placa_veiculo")), null, req, null);
            }
            default -> throw new IllegalArgumentException("Tipo de importação desconhecido: " + tipo);
        }
    }

    private Long veiculoPorPlaca(String placa) {
        if (placa == null) {
            throw new IllegalArgumentException("placa_veiculo: informe a placa do veículo.");
        }
        return veiculoRepository.findByPlaca(placa.toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new IllegalArgumentException(
                        "Não há veículo cadastrado com a placa " + placa.toUpperCase(Locale.ROOT)
                                + ". Cadastre-o (ou importe os veículos) antes."))
                .getId();
    }

    private <T> void validar(T req) {
        var violacoes = validator.validate(req);
        if (!violacoes.isEmpty()) {
            throw new IllegalArgumentException(violacoes.stream()
                    .map(ConstraintViolation::getMessage).sorted().collect(Collectors.joining("; ")));
        }
    }

    // ------------------------------------------------------------------------------------------------
    //  Leitura tolerante dos valores de uma linha
    // ------------------------------------------------------------------------------------------------

    /** Valores de uma linha, com conversão de tipos e mensagens que citam a coluna. */
    static final class Valores {
        private final Map<String, String> mapa;

        Valores(Map<String, String> mapa) { this.mapa = mapa == null ? Map.of() : mapa; }

        String texto(String coluna) {
            String t = mapa.get(coluna);
            if (t == null) return null;
            t = t.strip();
            return t.isEmpty() ? null : t;
        }

        Integer inteiro(String coluna) {
            String t = texto(coluna);
            if (t == null) return null;
            try {
                return Integer.valueOf(t.replace(".0", ""));
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException(coluna + ": '" + t + "' não é um número inteiro.");
            }
        }

        /** Aceita 6.19 e 6,19 (e 1.234,56). */
        BigDecimal decimal(String coluna) {
            String t = texto(coluna);
            if (t == null) return null;
            String limpo = t.replace("R$", "").replace(" ", "");
            if (limpo.contains(",")) {
                limpo = limpo.replace(".", "").replace(",", ".");
            }
            try {
                return new BigDecimal(limpo);
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException(coluna + ": '" + t + "' não é um número válido.");
            }
        }

        /** Aceita aaaa-mm-dd e dd/mm/aaaa. */
        LocalDate data(String coluna) {
            String t = texto(coluna);
            if (t == null) return null;
            try {
                return t.contains("/") ? LocalDate.parse(t, DATA_BR) : LocalDate.parse(t);
            } catch (DateTimeParseException e) {
                throw new IllegalArgumentException(coluna + ": data inválida '" + t + "' (use aaaa-mm-dd ou dd/mm/aaaa).");
            }
        }

        /** Aceita data (meia-noite) ou data e hora (aaaa-mm-dd hh:mm). */
        LocalDateTime dataHora(String coluna) {
            String t = texto(coluna);
            if (t == null) return null;
            try {
                String iso = t.replace(' ', 'T');
                if (iso.contains("T")) return LocalDateTime.parse(iso);
                return data(coluna).atStartOfDay();
            } catch (DateTimeParseException e) {
                throw new IllegalArgumentException(coluna + ": data/hora inválida '" + t + "' (use aaaa-mm-dd ou aaaa-mm-dd hh:mm).");
            }
        }

        /** "Carga", "carga", "EM ROTA" e "Em Rota" → CARGA, EM_ROTA. */
        <E extends Enum<E>> E enumeracao(String coluna, Class<E> tipo) {
            String t = texto(coluna);
            if (t == null) return null;
            String chave = Normalizer.normalize(t, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                    .toUpperCase(Locale.ROOT).replaceAll("[\\s-]+", "_");
            for (E e : tipo.getEnumConstants()) {
                if (e.name().equals(chave)) return e;
            }
            String opcoes = Arrays.stream(tipo.getEnumConstants()).map(Enum::name).collect(Collectors.joining(", "));
            throw new IllegalArgumentException(coluna + ": valor '" + t + "' inválido. Use: " + opcoes + ".");
        }
    }
}
