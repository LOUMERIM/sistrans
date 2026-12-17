package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.GastoConsumoRequest;
import com.loumerim.demo.dto.request.ImportacaoRequest;
import com.loumerim.demo.dto.response.ImportacaoResponse;
import com.loumerim.demo.model.GastoManutencao;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.repository.VeiculoRepository;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("ImportacaoService — Testes Unitários")
class ImportacaoServiceTest {

    @Mock private VeiculoService veiculoService;
    @Mock private MotoristasService motoristasService;
    @Mock private GastoManutencaoService manutencaoService;
    @Mock private GastoConsumoService consumoService;
    @Mock private VeiculoRepository veiculoRepository;

    private ImportacaoService service;

    @BeforeEach
    void setUp() {
        Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
        service = new ImportacaoService(veiculoService, motoristasService, manutencaoService, consumoService, veiculoRepository, validator);
    }

    private static ImportacaoRequest.Linha linha(int n, String... pares) {
        Map<String, String> m = new LinkedHashMap<>();
        for (int i = 0; i < pares.length; i += 2) m.put(pares[i], pares[i + 1]);
        return new ImportacaoRequest.Linha(n, m);
    }

    private static ImportacaoRequest.Linha veiculo(int n, String placa, String tipo, String capacidade) {
        return linha(n, "placa", placa, "modelo", "Strada", "marca", "Fiat", "ano_fabricacao", "2024",
                "tipo_uso", tipo, "capacidade", capacidade, "status", "", "quilometragem_atual", "1.500,5");
    }

    @Test
    @DisplayName("veículos: grava as linhas boas, aceita tipo_uso em minúsculas/acentuado e KM com vírgula")
    void veiculosGravaLinhasValidas() {
        var r = service.importar("veiculos", List.of(veiculo(2, "mno5p67", "carga", "650"), veiculo(3, "PQR1S23", "Misto", "5")));

        assertThat(r.importados()).isEqualTo(2);
        assertThat(r.erros()).isEmpty();
        ArgumentCaptor<Veiculo> cap = ArgumentCaptor.forClass(Veiculo.class);
        verify(veiculoService, org.mockito.Mockito.times(2)).salvar(cap.capture());
        Veiculo primeiro = cap.getAllValues().get(0);
        assertThat(primeiro.getPlaca()).isEqualTo("MNO5P67");
        assertThat(primeiro.getTipoUso()).isEqualTo(TipoUso.CARGA);
        assertThat(primeiro.getStatus()).isEqualTo(StatusVeiculo.DISPONIVEL);
        assertThat(primeiro.getQuilometragemAtual()).isEqualByComparingTo("1500.5");
    }

    @Test
    @DisplayName("veículos: linha inválida e linha duplicada entram no relatório de erros sem barrar as outras")
    void veiculosErrosPorLinha() {
        when(veiculoService.salvar(any())).thenAnswer(i -> {
            Veiculo v = i.getArgument(0);
            if (v.getPlaca().equals("DUP1A23")) throw new IllegalArgumentException("Já existe um veículo com a placa: DUP1A23");
            return v;
        });

        var r = service.importar("veiculos", List.of(
                veiculo(2, "OK1A234", "CARGA", "10"),
                veiculo(3, "DUP1A23", "CARGA", "10"),
                veiculo(4, "BAD1A23", "FOGUETE", "10"),
                veiculo(5, "NEG1A23", "CARGA", "-3")));

        assertThat(r.total()).isEqualTo(4);
        assertThat(r.importados()).isEqualTo(1);
        assertThat(r.comErro()).isEqualTo(3);
        assertThat(r.erros()).extracting(ImportacaoResponse.Erro::linha).containsExactly(3, 4, 5);
        assertThat(r.erros().get(0).mensagem()).contains("Já existe um veículo");
        assertThat(r.erros().get(1).mensagem()).contains("tipo_uso").contains("CARGA, PASSAGEIRO, MISTO");
        assertThat(r.erros().get(2).mensagem()).contains("Capacidade deve ser maior que zero");
    }

    @Test
    @DisplayName("falta de coluna obrigatória recusa o arquivo inteiro com mensagem clara")
    void colunaObrigatoriaAusente() {
        assertThatThrownBy(() -> service.importar("veiculos", List.of(linha(2, "placa", "ABC1D23", "modelo", "X"))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("marca").hasMessageContaining("tipo_uso").hasMessageContaining("capacidade");
        verify(veiculoService, never()).salvar(any());
    }

    @Test
    @DisplayName("tipo desconhecido é recusado")
    void tipoDesconhecido() {
        assertThatThrownBy(() -> service.importar("foguetes", List.of(linha(2, "a", "b"))))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("desconhecido");
    }

    @Test
    @DisplayName("motoristas: aceita datas dd/mm/aaaa e categoria em minúscula; e-mail inválido vira erro da linha")
    void motoristas() {
        var ok = linha(2, "nome", "Rafael Moura", "cnh", "98765432100", "categoria_cnh", "b", "validade_cnh", "20/08/2029",
                "telefone", "", "email", "rafael@email.com", "tipo_contrato", "Efetivo", "data_inicio_contrato", "2026-02-01",
                "data_fim_contrato", "");
        var ruim = linha(3, "nome", "Ana", "cnh", "111", "categoria_cnh", "B", "validade_cnh", "2029-01-01",
                "telefone", "", "email", "sem-arroba", "tipo_contrato", "EFETIVO", "data_inicio_contrato", "2026-02-01",
                "data_fim_contrato", "");

        var r = service.importar("motoristas", List.of(ok, ruim));

        assertThat(r.importados()).isEqualTo(1);
        assertThat(r.erros()).hasSize(1);
        assertThat(r.erros().get(0).linha()).isEqualTo(3);
        assertThat(r.erros().get(0).mensagem()).contains("E-mail inválido");
        ArgumentCaptor<Motoristas> cap = ArgumentCaptor.forClass(Motoristas.class);
        verify(motoristasService).salvar(cap.capture());
        assertThat(cap.getValue().getValidadeCnh()).isEqualTo(LocalDate.of(2029, 8, 20));
    }

    @Test
    @DisplayName("manutenções: acha o veículo pela placa e grava como histórico (sem mandar o veículo para a oficina)")
    void manutencoes() {
        Veiculo v = Veiculo.builder().id(7L).placa("ABC1D23").build();
        when(veiculoRepository.findByPlaca("ABC1D23")).thenReturn(Optional.of(v));

        var r = service.importar("manutencoes", List.of(
                linha(2, "placa_veiculo", "abc1d23", "data_manutencao", "15/11/2026", "tipo_manutencao", "Corretiva",
                        "descricao", "Troca da bomba d'água", "valor_total", "1.280,50", "oficina", "Mecânica", "km_na_manutencao", ""),
                linha(3, "placa_veiculo", "ZZZ0Z00", "data_manutencao", "", "tipo_manutencao", "PREVENTIVA",
                        "descricao", "Revisão", "valor_total", "100", "oficina", "", "km_na_manutencao", "")));

        assertThat(r.importados()).isEqualTo(1);
        assertThat(r.erros()).hasSize(1);
        assertThat(r.erros().get(0).mensagem()).contains("ZZZ0Z00").contains("Cadastre-o");
        ArgumentCaptor<GastoManutencao> cap = ArgumentCaptor.forClass(GastoManutencao.class);
        verify(manutencaoService).registrarHistorico(eq(7L), cap.capture());
        assertThat(cap.getValue().getValorTotal()).isEqualByComparingTo("1280.50");
        assertThat(cap.getValue().getDataManutencao()).isEqualTo(LocalDate.of(2026, 11, 15));
        verify(manutencaoService, never()).registrar(any(), any());
    }

    @Test
    @DisplayName("combustível: valor unitário com vírgula, total em branco, data opcional")
    void combustivel() {
        Veiculo v = Veiculo.builder().id(3L).placa("ABC1D23").build();
        when(veiculoRepository.findByPlaca("ABC1D23")).thenReturn(Optional.of(v));

        var r = service.importar("combustivel", List.of(
                linha(2, "placa_veiculo", "ABC1D23", "tipo_combustivel", "Diesel", "litros_kwh", "52,3",
                        "valor_unitario", "6,19", "valor_total", "", "posto_local", "Posto Centro", "data_abastecimento", "2026-11-20 08:30")));

        assertThat(r.importados()).isEqualTo(1);
        ArgumentCaptor<GastoConsumoRequest> cap = ArgumentCaptor.forClass(GastoConsumoRequest.class);
        verify(consumoService).registrar(eq(3L), eq(null), cap.capture(), eq(null));
        assertThat(cap.getValue().litrosKwh()).isEqualByComparingTo(new BigDecimal("52.3"));
        assertThat(cap.getValue().valorUnitario()).isEqualByComparingTo(new BigDecimal("6.19"));
        assertThat(cap.getValue().dataAbastecimento()).isEqualTo(java.time.LocalDateTime.of(2026, 11, 20, 8, 30));
    }
}
