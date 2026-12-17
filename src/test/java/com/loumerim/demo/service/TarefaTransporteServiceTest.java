package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.CategoriaCNH;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.model.enums.Tipocontrato;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("TarefaTransporteService — Testes Unitários")
class TarefaTransporteServiceTest {

    @Mock
    private TarefaTransporteRepository repository;

    @Mock
    private SolicitacaoViagemService solicitacaoViagemService;

    // Necessário: concluir() dispara o snapshot da rota (Traccar → banco). Sem
    // este mock, a dependência fica nula e concluir() estoura NullPointerException.
    @Mock
    private RastreamentoService rastreamentoService;

    @InjectMocks
    private TarefaTransporteService service;

    private Veiculo veiculo;
    private TarefaTransporte tarefa;
    private Motoristas motorista;

    @BeforeEach
    void setUp() {
        veiculo = Veiculo.builder()
                .id(1L)
                .placa("BRA2E19")
                .modelo("Sprinter 415")
                .marca("Mercedes-Benz")
                .tipoUso(TipoUso.CARGA)
                .capacidade(BigDecimal.valueOf(1500.0))
                .status(StatusVeiculo.DISPONIVEL)
                .quilometragemAtual(BigDecimal.valueOf(10000.0))
                .build();

        motorista = Motoristas.builder()
                .id(10L)
                .nome("João da Silva")
                .cnh("12345678901")
                .categoriaCnh(CategoriaCNH.B)
                .validadeCnh(LocalDate.now().plusYears(1))
                .status(StatusMotorista.DISPONIVEL)
                .tipoContrato(Tipocontrato.EFETIVO)
                .build();

        tarefa = TarefaTransporte.builder()
                .id(1L)
                .veiculo(veiculo)
                .motorista(motorista)
                .descricaoOrigem("Campinas - SP")
                .descricaoDestino("Manaus - AM")
                .kmEsperada(BigDecimal.valueOf(785.0))
                .statusTarefa(StatusTarefa.AGENDADA)
                .build();
    }

    @Test
    @DisplayName("criar — deve lançar exception quando tipoUso não for informado")
    void criar_deveLancarExceptionQuandoTipoUsoNaoInformado() {
        var novaTarefa = TarefaTransporte.builder()
                .descricaoOrigem("Origem").descricaoDestino("Destino").build();

        assertThatThrownBy(() -> service.criar(novaTarefa, null, null, null))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Tipo de uso é obrigatório");
    }

    @Test
    @DisplayName("iniciar — deve mudar status para EM_ANDAMENTO e veículo para EM_ROTA")
    void iniciar_deveMudarStatusParaEmAndamento() {
        when(repository.findByIdWithRelations(1L)).thenReturn(Optional.of(tarefa));
        when(repository.save(any())).thenAnswer(i -> i.getArgument(0));

        var resultado = service.iniciar(1L);

        assertThat(resultado.getStatusTarefa()).isEqualTo(StatusTarefa.EM_ANDAMENTO);
        assertThat(resultado.getDataInicio()).isNotNull();
        assertThat(veiculo.getStatus()).isEqualTo(StatusVeiculo.EM_ROTA);
    }

    @Test
    @DisplayName("iniciar — deve lançar exception quando tarefa não estiver AGENDADA")
    void iniciar_deveLancarExceptionQuandoNaoAgendada() {
        tarefa.setStatusTarefa(StatusTarefa.EM_ANDAMENTO);
        when(repository.findByIdWithRelations(1L)).thenReturn(Optional.of(tarefa));

        assertThatThrownBy(() -> service.iniciar(1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("AGENDADA");
    }

    @Test
    @DisplayName("concluir — deve registrar KM e liberar o veículo")
    void concluir_deveRegistrarKmELiberarVeiculo() {
        tarefa.setStatusTarefa(StatusTarefa.EM_ANDAMENTO);
        when(repository.findByIdWithRelations(1L)).thenReturn(Optional.of(tarefa));
        when(repository.save(any())).thenAnswer(i -> i.getArgument(0));

        var resultado = service.concluir(1L, null, BigDecimal.valueOf(800.0));

        assertThat(resultado.getStatusTarefa()).isEqualTo(StatusTarefa.CONCLUIDA);
        assertThat(resultado.getKmRodada()).isEqualTo(BigDecimal.valueOf(800.0));
        assertThat(veiculo.getQuilometragemAtual()).isEqualTo(BigDecimal.valueOf(10800.0)); // 10000 + 800
        assertThat(veiculo.getStatus()).isEqualTo(StatusVeiculo.DISPONIVEL);
    }

    @Test
    @DisplayName("cancelar — não deve cancelar tarefa já CONCLUIDA")
    void cancelar_naoDeveCancelarTarefaConcluida() {
        tarefa.setStatusTarefa(StatusTarefa.CONCLUIDA);
        when(repository.findByIdWithRelations(1L)).thenReturn(Optional.of(tarefa));

        assertThatThrownBy(() -> service.cancelar(1L, "Motivo"))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("concluída");
    }

    @Test
    @DisplayName("listarTodos — deve buscar tarefas com relacionamentos carregados")
    void listarTodos_deveBuscarTarefasComRelacionamentos() {
        when(repository.findAllWithRelations()).thenReturn(List.of(tarefa));

        var resultado = service.listarTodos();

        assertThat(resultado).containsExactly(tarefa);
        verify(repository).findAllWithRelations();
        verify(repository, never()).findAll();
    }

    @Test
    @DisplayName("buscarPorId — deve lançar exception quando não encontrar")
    void buscarPorId_deveLancarExceptionQuandoNaoEncontrar() {
        when(repository.findByIdWithRelations(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.buscarPorId(99L))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }
}