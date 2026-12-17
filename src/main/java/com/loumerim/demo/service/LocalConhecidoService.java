package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.LocalConhecidoRequest;
import com.loumerim.demo.model.LocalConhecido;
import com.loumerim.demo.repository.LocalConhecidoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Busca e manutenção dos locais conhecidos (unidades, postos, sede…). A busca ignora acento e maiúsculas,
 * entende "Unidade 1", "UN1", "1ª unidade" e acha pelo município, apelido ou pedaço do endereço.
 */
@Service
@RequiredArgsConstructor
public class LocalConhecidoService {
    public static final Set<String> TIPOS = Set.of("ZONA", "POSTO", "ORGAO", "OUTRO");
    public static final Set<String> PRECISOES = Set.of("EXATA", "RUA", "CIDADE");
    // O local tem de estar no Brasil: pega latitude/longitude trocadas ou sinal esquecido.
    private static final double LAT_MIN = -34.0, LAT_MAX = 6.0, LON_MIN = -74.5, LON_MAX = -34.0;
    private static final Set<String> PALAVRAS_VAZIAS = Set.of("de", "da", "do", "das", "dos", "e", "a", "o", "em", "na", "no", "para", "pra");
    private static final long VALIDADE_CACHE_MS = 30_000;

    private static final Pattern ZONA_ANTES = Pattern.compile("(?:^| )(?:un|unidade)\\s*0*(\\d{1,2})(?: |$)");
    private static final Pattern ZONA_DEPOIS = Pattern.compile("(?:^| )0*(\\d{1,2})\\s*[ao]?\\s+(?:un|unidade)(?: |$)");

    private final LocalConhecidoRepository repository;

    private volatile List<LocalConhecido> cache = List.of();
    private volatile long cacheEm = 0;

    /** Um local encontrado e a nota que ele recebeu (maior = mais parecido com o que foi digitado). */
    public record Achado(LocalConhecido local, double nota) {}

    // ------------------------------------------------------------------ busca

    /** Até {@code limite} locais, do mais ao menos parecido. Consulta vazia devolve as unidades em ordem, depois os demais. */
    public List<Achado> buscar(String consulta, int limite) {
        List<LocalConhecido> todos = ativos();
        String q = normalizar(consulta);
        if (q.isEmpty()) {
            return todos.stream().sorted(ORDEM_PADRAO).limit(limite).map(l -> new Achado(l, 0)).toList();
        }
        Integer numeroDaZona = numeroDaZona(q);
        List<String> tokens = Arrays.stream(q.split(" ")).filter(t -> !PALAVRAS_VAZIAS.contains(t)).filter(t -> t.length() >= 2 || t.chars().allMatch(Character::isDigit)).toList();
        List<Achado> achados = new ArrayList<>();
        for (LocalConhecido l : todos) {
            double nota = 0;
            if (numeroDaZona != null && ("UN-" + numeroDaZona).equals(l.getChave())) {
                nota = 1000;
            } else if (!tokens.isEmpty()) {
                nota = notaPorPalavras(l, tokens);
                if (normalizar(l.getNome()).startsWith(q)) {
                    nota += 5;
                }
            }
            if (nota > 0) {
                achados.add(new Achado(l, nota));
            }
        }
        achados.sort(Comparator.comparingDouble(Achado::nota).reversed().thenComparing(a -> a.local().getNome()));
        return achados.stream().limit(limite).toList();
    }

    /**
     * Consulta que fala de unidade ou sede da própria organização: são lugares da região configurada, então a busca
     * no mapa nunca deve sair dela (o OpenStreetMap devolveria, por exemplo, a "unidade 1" de outra cidade).
     */
    public static boolean pareceLocalInterno(String consulta) {
        String n = normalizar(consulta);
        return numeroDaZona(n) != null || Pattern.compile("(?:^| )(?:unidade|unidades|sede|un\\d*)(?: |$)").matcher(n).find();
    }

    /** "un1", "unidade 01", "1a un", "unidade 7" → o número da unidade; nulo quando não é esse tipo de consulta. */
    static Integer numeroDaZona(String normalizada) {
        Matcher m = ZONA_ANTES.matcher(normalizada);
        if (m.find()) {
            return Integer.valueOf(m.group(1));
        }
        m = ZONA_DEPOIS.matcher(normalizada);
        return m.find() ? Integer.valueOf(m.group(1)) : null;
    }

    private double notaPorPalavras(LocalConhecido l, List<String> tokens) {
        List<String> nome = palavras(l.getNome());
        List<String> apelidos = palavras(l.getApelidos());
        List<String> municipio = palavras(l.getMunicipio());
        List<String> endereco = palavras(l.getEndereco());
        double total = 0;
        for (String t : tokens) {
            double melhor = Math.max(Math.max(pesoDe(nome, t, 4), pesoDe(apelidos, t, 3)), Math.max(pesoDe(municipio, t, 3), pesoDe(endereco, t, 1.5)));
            if (melhor == 0) {
                return 0; // todas as palavras digitadas precisam aparecer em algum lugar do cadastro
            }
            total += melhor;
        }
        return total;
    }

    private static double pesoDe(List<String> palavras, String token, double peso) {
        double melhor = 0;
        for (String p : palavras) {
            if (p.equals(token)) {
                return peso;
            }
            if (p.startsWith(token)) {
                melhor = Math.max(melhor, peso * 0.8);
            } else if (token.length() >= 4 && p.contains(token)) {
                melhor = Math.max(melhor, peso * 0.4);
            }
        }
        return melhor;
    }

    private static List<String> palavras(String texto) {
        String n = normalizar(texto);
        return n.isEmpty() ? List.of() : Arrays.asList(n.split(" "));
    }

    /** minúsculas, sem acento, "1ª" vira "1a", pontuação vira espaço. */
    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String s = texto.replace('ª', 'a').replace('º', 'o').replace('°', 'o');
        s = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT);
        return s.replaceAll("[^a-z0-9]+", " ").trim();
    }

    private static final Comparator<LocalConhecido> ORDEM_PADRAO = Comparator
            .comparingInt((LocalConhecido l) -> switch (l.getTipo()) { case "ZONA" -> 0; case "ORGAO" -> 1; case "POSTO" -> 2; default -> 3; })
            .thenComparing(l -> numeroNoFim(l.getChave()))
            .thenComparing(LocalConhecido::getNome);

    private static int numeroNoFim(String chave) {
        Matcher m = Pattern.compile("(\\d+)$").matcher(chave == null ? "" : chave);
        return m.find() ? Integer.parseInt(m.group(1)) : Integer.MAX_VALUE;
    }

    // ------------------------------------------------------------------ texto para a lista

    /** Endereço sem o nome do prédio e sem o CEP: "Av. das Flores, nº 760, Centro". */
    public static String enderecoCurto(String endereco) {
        if (endereco == null || endereco.isBlank()) {
            return "";
        }
        List<String> partes = new ArrayList<>();
        for (String parte : endereco.split(" — ")) {
            String p = parte.trim();
            if (p.isEmpty() || p.toUpperCase(Locale.ROOT).startsWith("CEP") || p.matches("(?i)^(f[óo]rum|edif[íi]cio|pr[ée]dio|sede)\\b.*")) {
                continue;
            }
            partes.add(p);
        }
        return partes.isEmpty() ? endereco.trim() : String.join(" — ", partes);
    }

    // ------------------------------------------------------------------ consulta e cadastro

    public List<LocalConhecido> ativos() {
        long agora = System.currentTimeMillis();
        if (agora - cacheEm > VALIDADE_CACHE_MS) {
            cache = List.copyOf(repository.findByAtivoTrue());
            cacheEm = agora;
        }
        return cache;
    }

    private void invalidar() {
        cacheEm = 0;
    }

    public List<LocalConhecido> listarTodos() {
        return repository.findAll().stream().sorted(ORDEM_PADRAO).toList();
    }

    @Transactional
    public LocalConhecido criar(LocalConhecidoRequest r) {
        LocalConhecido l = LocalConhecido.builder()
                .chave("MANUAL-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT))
                .origem(LocalConhecido.ORIGEM_MANUAL).build();
        aplicar(l, r);
        LocalConhecido salvo = repository.save(l);
        invalidar();
        return salvo;
    }

    /** Editar na mão torna o registro MANUAL: a sincronização com o agendamento deixa de sobrescrevê-lo. */
    @Transactional
    public LocalConhecido atualizar(Long id, LocalConhecidoRequest r) {
        LocalConhecido l = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Local conhecido não encontrado."));
        aplicar(l, r);
        l.setOrigem(LocalConhecido.ORIGEM_MANUAL);
        LocalConhecido salvo = repository.save(l);
        invalidar();
        return salvo;
    }

    @Transactional
    public void excluir(Long id) {
        if (!repository.existsById(id)) {
            throw new IllegalArgumentException("Local conhecido não encontrado.");
        }
        repository.deleteById(id);
        invalidar();
    }

    private void aplicar(LocalConhecido l, LocalConhecidoRequest r) {
        if (r.nome() == null || r.nome().isBlank()) {
            throw new IllegalArgumentException("Informe o nome do local.");
        }
        String tipo = r.tipo() == null ? "OUTRO" : r.tipo().trim().toUpperCase(Locale.ROOT);
        if (!TIPOS.contains(tipo)) {
            throw new IllegalArgumentException("Tipo inválido. Use ZONA, POSTO, ORGAO ou OUTRO.");
        }
        validarCoordenadas(r.latitude(), r.longitude());
        String precisao = r.precisao() == null || r.precisao().isBlank() ? null : r.precisao().trim().toUpperCase(Locale.ROOT);
        if (precisao != null && !PRECISOES.contains(precisao)) {
            throw new IllegalArgumentException("Precisão inválida. Use EXATA, RUA ou CIDADE.");
        }
        l.setNome(limitar(r.nome().trim(), 200, "O nome"));
        l.setApelidos(limitar(vazioParaNulo(r.apelidos()), 600, "Os apelidos"));
        l.setTipo(tipo);
        l.setMunicipio(limitar(vazioParaNulo(r.municipio()), 100, "O município"));
        l.setEndereco(limitar(vazioParaNulo(r.endereco()), 255, "O endereço"));
        l.setLatitude(r.latitude().setScale(6, RoundingMode.HALF_UP));
        l.setLongitude(r.longitude().setScale(6, RoundingMode.HALF_UP));
        l.setPrecisao(precisao != null ? precisao : "EXATA");
        l.setAtivo(r.ativo() == null || r.ativo());
    }

    static void validarCoordenadas(BigDecimal lat, BigDecimal lon) {
        if (lat == null || lon == null) {
            throw new IllegalArgumentException("Informe a latitude e a longitude.");
        }
        if (lat.doubleValue() < LAT_MIN || lat.doubleValue() > LAT_MAX || lon.doubleValue() < LON_MIN || lon.doubleValue() > LON_MAX) {
            throw new IllegalArgumentException("Coordenadas fora do Brasil. Confira a latitude e a longitude (no Brasil, a longitude é sempre negativa).");
        }
    }

    private static String vazioParaNulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String limitar(String s, int max, String campo) {
        if (s != null && s.length() > max) {
            throw new IllegalArgumentException(campo + " deve ter até " + max + " caracteres.");
        }
        return s;
    }

    // ------------------------------------------------------------------ sincronização com o agendamento

    /** Dados de um local publicado pelo sistema de agendamento. */
    public record DoAgendamento(Long id, String nome, String tipo, String zonaNome, String municipio, String endereco,
                                BigDecimal latitude, BigDecimal longitude, String precisao) {}

    public record ResultadoSincronizacao(int criados, int atualizados, int mantidosManuais, int desativados, int semCoordenadas) {}

    /**
     * Atualiza a tabela a partir da lista do agendamento: cria os novos, atualiza os existentes (a menos que tenham sido
     * editados aqui, MANUAL) e desativa o que o agendamento deixou de publicar. Quem manda no endereço é o agendamento.
     */
    @Transactional
    public ResultadoSincronizacao sincronizar(List<DoAgendamento> locais) {
        int criados = 0, atualizados = 0, manuais = 0, semCoord = 0;
        Set<String> chavesRecebidas = new HashSet<>();
        for (DoAgendamento d : locais) {
            if (d.latitude() == null || d.longitude() == null) {
                semCoord++;
                continue;
            }
            String chave = chaveDe(d);
            chavesRecebidas.add(chave);
            Optional<LocalConhecido> existente = repository.findByChave(chave);
            if (existente.isPresent() && LocalConhecido.ORIGEM_MANUAL.equals(existente.get().getOrigem())) {
                manuais++;
                continue;
            }
            LocalConhecido l = existente.orElseGet(() -> LocalConhecido.builder().chave(chave).build());
            boolean novo = l.getId() == null;
            l.setNome(nomeDe(d));
            l.setApelidos(apelidosDe(d));
            l.setTipo("POSTO".equals(d.tipo()) ? "POSTO" : "ZONA");
            l.setMunicipio(d.municipio());
            l.setEndereco(d.endereco());
            l.setLatitude(d.latitude().setScale(6, RoundingMode.HALF_UP));
            l.setLongitude(d.longitude().setScale(6, RoundingMode.HALF_UP));
            l.setPrecisao(d.precisao() != null && PRECISOES.contains(d.precisao()) ? d.precisao() : "EXATA");
            l.setOrigem(LocalConhecido.ORIGEM_AGENDAMENTO);
            l.setIdExterno(d.id());
            l.setAtivo(true);
            repository.save(l);
            if (novo) criados++; else atualizados++;
        }
        int desativados = 0;
        for (LocalConhecido l : repository.findByOrigem(LocalConhecido.ORIGEM_AGENDAMENTO)) {
            if (l.isAtivo() && !chavesRecebidas.contains(l.getChave())) {
                l.setAtivo(false);
                repository.save(l);
                desativados++;
            }
        }
        invalidar();
        return new ResultadoSincronizacao(criados, atualizados, manuais, desativados, semCoord);
    }

    /** Unidades "Unidade 3", "UN3", "3ª Unidade" → UN-3; o resto → AGENDAMENTO-id. */
    static String chaveDe(DoAgendamento d) {
        if (!"POSTO".equals(d.tipo())) {
            Integer n = numeroDaZona(normalizar(d.nome()));
            if (n == null) {
                Matcher m = Pattern.compile("^\\D*(\\d{1,2})\\D*$").matcher(d.nome() == null ? "" : d.nome());
                n = m.matches() ? Integer.valueOf(m.group(1)) : null;
            }
            if (n != null) {
                return "UN-" + n;
            }
        }
        return "AGENDAMENTO-" + d.id();
    }

    static String nomeDe(DoAgendamento d) {
        String chave = chaveDe(d);
        if (chave.startsWith("UN-")) {
            return "Unidade " + chave.substring(3) + (d.municipio() != null ? " — " + d.municipio() : "");
        }
        if ("POSTO".equals(d.tipo())) {
            return d.nome() + (d.zonaNome() != null ? " (posto da " + d.zonaNome() + ")" : "");
        }
        return d.nome();
    }

    static String apelidosDe(DoAgendamento d) {
        List<String> a = new ArrayList<>();
        a.add(d.nome());
        String chave = chaveDe(d);
        if (chave.startsWith("UN-")) {
            String n = chave.substring(3);
            a.addAll(List.of("UN " + n, "UN" + n, "Unidade " + n));
            if (d.municipio() != null) {
                a.add("Unidade " + d.municipio());
            }
        } else if (d.municipio() != null) {
            a.add("Unidade " + d.municipio());
        }
        if (d.endereco() != null) {
            String primeira = d.endereco().split(" — ")[0].trim();
            if (primeira.matches("(?i)^(f[óo]rum|edif[íi]cio|pr[ée]dio|sede)\\b.*")) {
                a.add(primeira);
            }
        }
        String junto = String.join(";", a);
        return junto.length() > 600 ? junto.substring(0, 600) : junto;
    }
}
