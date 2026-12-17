package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.LocalConhecidoRequest;
import com.loumerim.demo.model.LocalConhecido;
import com.loumerim.demo.repository.LocalConhecidoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
@DisplayName("LocalConhecidoService — busca e sincronização")
class LocalConhecidoServiceTest {

    @Mock
    private LocalConhecidoRepository repository;

    private LocalConhecidoService service;

    private static LocalConhecido zona(int n, String municipio, String predio) {
        return LocalConhecido.builder().id((long) n).chave("UN-" + n).nome("Unidade " + n + " — " + municipio)
                .apelidos("UN " + n + ";UN" + n + ";Unidade " + n + ";Unidade " + municipio + ";" + predio)
                .tipo("ZONA").municipio(municipio).endereco(predio + " — Av. Teste, s/n — CEP 13000-000")
                .latitude(new BigDecimal("-22.9")).longitude(new BigDecimal("-47.06")).precisao("RUA").origem("AGENDAMENTO").ativo(true).build();
    }

    @BeforeEach
    void preparar() {
        List<LocalConhecido> base = new ArrayList<>(List.of(
                zona(1, "Campinas", "Edifício Central"),
                zona(2, "Jundiaí", "Edifício Norte"),
                zona(5, "Campinas", "Edifício Sul"),
                zona(6, "Sorocaba", "Edifício Leste"),
                zona(8, "Piracicaba", "Edifício Oeste"),
                LocalConhecido.builder().id(99L).chave("SEDE").nome("Sede da organização")
                        .apelidos("sede;matriz;administração central").tipo("ORGAO").municipio("Campinas")
                        .endereco("Av. das Flores, Centro").latitude(new BigDecimal("-22.905600")).longitude(new BigDecimal("-47.060800"))
                        .precisao("EXATA").origem("MANUAL").ativo(true).build()));
        when(repository.findByAtivoTrue()).thenReturn(base);
        service = new LocalConhecidoService(repository);
    }

    private String primeiro(String consulta) {
        var r = service.buscar(consulta, 5);
        return r.isEmpty() ? null : r.get(0).local().getChave();
    }

    @Test
    @DisplayName("entende as várias formas de escrever o número da unidade")
    void numeroDaUnidade() {
        for (String q : new String[]{"Unidade 1", "UN1", "un 1", "unidade 01", "1a unidade", "1ª Unidade", "1º unidade"}) {
            assertThat(primeiro(q)).as(q).isEqualTo("UN-1");
        }
        assertThat(primeiro("UN5")).isEqualTo("UN-5");
        assertThat(primeiro("unidade 8")).isEqualTo("UN-8");
    }

    @Test
    @DisplayName("acha pelo município, apelido e nome do prédio, ignorando acento")
    void achaPorMunicipioEApelido() {
        assertThat(primeiro("unidade Piracicaba")).isEqualTo("UN-8");
        assertThat(primeiro("edifício leste")).isEqualTo("UN-6");
        assertThat(primeiro("Jundiai")).isEqualTo("UN-2");
        assertThat(primeiro("Edificio Sul")).isEqualTo("UN-5");
        assertThat(primeiro("sede")).isEqualTo("SEDE");
        assertThat(primeiro("administração central")).isEqualTo("SEDE");
    }

    @Test
    @DisplayName("o município devolve as duas unidades da cidade")
    void duasUnidadesDaMesmaCidade() {
        var chaves = service.buscar("unidade campinas", 5).stream().map(a -> a.local().getChave()).toList();
        assertThat(chaves).contains("UN-1", "UN-5");
    }

    @Test
    @DisplayName("unidade inexistente e texto sem relação não devolvem nada")
    void semResultadoSeNaoHaCorrespondencia() {
        assertThat(service.buscar("unidade 12", 5)).isEmpty();
        assertThat(service.buscar("xyzxyz", 5)).isEmpty();
        assertThat(service.buscar("Recife", 5)).isEmpty();
    }

    @Test
    @DisplayName("consulta vazia lista as unidades em ordem e depois a sede")
    void consultaVaziaListaEmOrdem() {
        var chaves = service.buscar("", 10).stream().map(a -> a.local().getChave()).toList();
        assertThat(chaves).containsExactly("UN-1", "UN-2", "UN-5", "UN-6", "UN-8", "SEDE");
    }

    @Test
    @DisplayName("reconhece consulta de local interno (para a busca não sair da região)")
    void pareceLocalInterno() {
        for (String q : new String[]{"1ª Unidade", "UN3", "unidade", "sede da empresa", "unidade 4"}) {
            assertThat(LocalConhecidoService.pareceLocalInterno(q)).as(q).isTrue();
        }
        for (String q : new String[]{"Avenida Brasil", "Manaus", "Aeroporto de Campinas", "Posto Jundiaí"}) {
            assertThat(LocalConhecidoService.pareceLocalInterno(q)).as(q).isFalse();
        }
    }

    @Test
    @DisplayName("endereço curto tira o nome do prédio e o CEP")
    void enderecoCurto() {
        assertThat(LocalConhecidoService.enderecoCurto("Edifício X — Av. das Flores, nº 760, Centro — CEP 01001-000"))
                .isEqualTo("Av. das Flores, nº 760, Centro");
        assertThat(LocalConhecidoService.enderecoCurto("Rua Sete, nº 640/01, Vila Nova — CEP 13000-000"))
                .isEqualTo("Rua Sete, nº 640/01, Vila Nova");
        assertThat(LocalConhecidoService.enderecoCurto(null)).isEmpty();
    }

    // ------------------------------------------------------------------ cadastro

    private static LocalConhecidoRequest pedido(String lat, String lon) {
        return new LocalConhecidoRequest("Garagem da organização", "garagem;oficina", "outro", "Campinas", "Av. X", new BigDecimal(lat), new BigDecimal(lon), null, null);
    }

    @Test
    @DisplayName("cadastro valida nome, tipo e coordenadas dentro do Brasil, e arredonda para 6 casas")
    void cadastroValida() {
        when(repository.save(any(LocalConhecido.class))).thenAnswer(i -> i.getArgument(0));
        var salvo = service.criar(pedido("-23.5505201234", "-46.63330812"));
        assertThat(salvo.getTipo()).isEqualTo("OUTRO");
        assertThat(salvo.getLatitude()).isEqualByComparingTo("-23.550520");
        assertThat(salvo.getOrigem()).isEqualTo("MANUAL");
        assertThat(salvo.getChave()).startsWith("MANUAL-");

        assertThatThrownBy(() -> service.criar(pedido("-46.6", "-23.5"))).isInstanceOf(IllegalArgumentException.class); // trocadas
        assertThatThrownBy(() -> service.criar(new LocalConhecidoRequest(" ", null, "ZONA", null, null, new BigDecimal("-23.5"), new BigDecimal("-46.6"), null, null)))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> service.criar(new LocalConhecidoRequest("X", null, "INVALIDO", null, null, new BigDecimal("-23.5"), new BigDecimal("-46.6"), null, null)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    @DisplayName("editar na mão torna o registro MANUAL")
    void editarViraManual() {
        LocalConhecido l = zona(3, "Americana", "Edifício X");
        l.setOrigem("AGENDAMENTO");
        when(repository.findById(3L)).thenReturn(Optional.of(l));
        when(repository.save(any(LocalConhecido.class))).thenAnswer(i -> i.getArgument(0));

        var salvo = service.atualizar(3L, pedido("-22.7", "-47.3"));

        assertThat(salvo.getOrigem()).isEqualTo("MANUAL");
    }

    // ------------------------------------------------------------------ sincronização

    private static LocalConhecidoService.DoAgendamento ag(long id, String nome, String tipo, String municipio, String lat, String lon) {
        return new LocalConhecidoService.DoAgendamento(id, nome, tipo, null, municipio, "Edifício Y — Av. Z", lat == null ? null : new BigDecimal(lat),
                lon == null ? null : new BigDecimal(lon), "RUA");
    }

    @Test
    @DisplayName("a chave da unidade do agendamento segue o número da unidade")
    void chaveDaUnidade() {
        assertThat(LocalConhecidoService.chaveDe(ag(1, "UN1", "ZONA", "Campinas", "-22.9", "-47.0"))).isEqualTo("UN-1");
        assertThat(LocalConhecidoService.chaveDe(ag(2, "Unidade 2", "ZONA", "Jundiaí", "-23.1", "-46.8"))).isEqualTo("UN-2");
        assertThat(LocalConhecidoService.chaveDe(ag(3, "3ª Unidade", "ZONA", "Americana", "-22.7", "-47.3"))).isEqualTo("UN-3");
        assertThat(LocalConhecidoService.chaveDe(ag(40, "Posto Vila Nova", "POSTO", "Vila Nova", "-22.9", "-47.0"))).isEqualTo("AGENDAMENTO-40");
        assertThat(LocalConhecidoService.nomeDe(ag(2, "Unidade 2", "ZONA", "Jundiaí", "-23.1", "-46.8"))).isEqualTo("Unidade 2 — Jundiaí");
    }

    @Test
    @DisplayName("sincronizar cria, atualiza, respeita os manuais, ignora sem coordenadas e desativa o que sumiu")
    void sincronizar() {
        LocalConhecido existente = zona(1, "Campinas", "Edifício A");
        LocalConhecido manual = zona(2, "Jundiaí", "Edifício B");
        manual.setOrigem("MANUAL");
        LocalConhecido antigo = LocalConhecido.builder().id(7L).chave("AGENDAMENTO-77").nome("Posto velho").tipo("POSTO").origem("AGENDAMENTO")
                .latitude(new BigDecimal("-22.0")).longitude(new BigDecimal("-47.0")).ativo(true).build();
        when(repository.findByChave("UN-1")).thenReturn(Optional.of(existente));
        when(repository.findByChave("UN-2")).thenReturn(Optional.of(manual));
        when(repository.findByChave("AGENDAMENTO-50")).thenReturn(Optional.empty());
        when(repository.findByOrigem("AGENDAMENTO")).thenReturn(List.of(antigo));
        when(repository.save(any(LocalConhecido.class))).thenAnswer(i -> i.getArgument(0));

        var r = service.sincronizar(List.of(
                ag(1, "UN1", "ZONA", "Campinas", "-22.911111", "-47.011111"),
                ag(2, "UN2", "ZONA", "Jundiaí", "-23.1", "-46.8"),
                ag(50, "Posto Novo", "POSTO", "Valinhos", "-22.97", "-47.0"),
                ag(60, "Posto sem mapa", "POSTO", "X", null, null)));

        assertThat(r.criados()).isEqualTo(1);
        assertThat(r.atualizados()).isEqualTo(1);
        assertThat(r.mantidosManuais()).isEqualTo(1);
        assertThat(r.semCoordenadas()).isEqualTo(1);
        assertThat(r.desativados()).isEqualTo(1);
        assertThat(existente.getOrigem()).isEqualTo("AGENDAMENTO");
        assertThat(existente.getLatitude()).isEqualByComparingTo("-22.911111");
        assertThat(manual.getLatitude()).isEqualByComparingTo("-22.9"); // intacto
        assertThat(antigo.isAtivo()).isFalse();
    }
}
