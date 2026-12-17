package com.loumerim.demo.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

@DisplayName("SincronizacaoLocaisService")
class SincronizacaoLocaisServiceTest {

    @Test
    @DisplayName("lê a lista pública do agendamento (id, nome, tipo, município, coordenadas, precisão)")
    void interpretaALista() throws Exception {
        var json = new ObjectMapper().readTree("""
                [{"id":1,"nome":"UN1","tipo":"ZONA","zonaId":null,"zonaNome":null,"endereco":"Edifício — Av. X","municipio":"Campinas",
                  "latitude":-22.905600,"longitude":-47.060800,"precisao":"RUA","comoChegarUrl":"https://x"},
                 {"id":5,"nome":"Posto A","tipo":"POSTO","zonaId":1,"zonaNome":"UN1","endereco":null,"municipio":"Valinhos",
                  "latitude":null,"longitude":null,"precisao":null}]""");

        var lista = SincronizacaoLocaisService.interpretar(json);

        assertThat(lista).hasSize(2);
        assertThat(lista.get(0).latitude()).isEqualByComparingTo("-22.905600");
        assertThat(lista.get(0).precisao()).isEqualTo("RUA");
        assertThat(lista.get(1).latitude()).isNull();
        assertThat(lista.get(1).zonaNome()).isEqualTo("UN1");
        assertThat(SincronizacaoLocaisService.interpretar(null)).isEmpty();
    }

    @Test
    @DisplayName("sem URL configurada fica desligada e não tenta nada")
    void desligadaSemUrl() {
        var s = new SincronizacaoLocaisService(mock(LocalConhecidoService.class), "");
        var r = s.sincronizarAgora();
        assertThat(r.executada()).isFalse();
        assertThat(r.mensagem()).contains("desligada");
    }
}
