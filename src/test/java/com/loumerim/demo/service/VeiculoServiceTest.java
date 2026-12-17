package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.repository.VeiculoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("VeiculoService — Testes Unitários")
class VeiculoServiceTest {

    @Mock
    private VeiculoRepository repository;

    @InjectMocks
    private VeiculoService service;

    private Veiculo veiculo;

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
                .quilometragemAtual(BigDecimal.valueOf(12450.0))
                .build();
    }

    @Test
    @DisplayName("listarTodos — deve retornar lista do repositório")
    void listarTodos_deveRetornarLista() {
        when(repository.findAll()).thenReturn(List.of(veiculo));

        var resultado = service.listarTodos();

        assertThat(resultado).hasSize(1);
        assertThat(resultado.get(0).getPlaca()).isEqualTo("BRA2E19");
        verify(repository).findAll();
    }

    @Test
    @DisplayName("buscarPorId — deve retornar veículo quando existir")
    void buscarPorId_deveRetornarVeiculo() {
        when(repository.findById(1L)).thenReturn(Optional.of(veiculo));

        var resultado = service.buscarPorId(1L);

        assertThat(resultado.getPlaca()).isEqualTo("BRA2E19");
    }

    @Test
    @DisplayName("buscarPorId — deve lançar exception quando não encontrar")
    void buscarPorId_deveLancarExceptionQuandoNaoEncontrar() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.buscarPorId(99L))
                .isInstanceOf(RecursoNaoEncontradoException.class)
                .hasMessageContaining("99");
    }

    @Test
    @DisplayName("salvar — deve salvar quando a placa for única")
    void salvar_deveSalvarQuandoPlacaUnica() {
        when(repository.existsByPlaca("BRA2E19")).thenReturn(false);
        when(repository.save(veiculo)).thenReturn(veiculo);

        var resultado = service.salvar(veiculo);

        assertThat(resultado.getPlaca()).isEqualTo("BRA2E19");
        verify(repository).save(veiculo);
    }

    @Test
    @DisplayName("salvar — deve lançar exception quando a placa já existir")
    void salvar_deveLancarExceptionQuandoPlacaDuplicada() {
        when(repository.existsByPlaca("BRA2E19")).thenReturn(true);

        assertThatThrownBy(() -> service.salvar(veiculo))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("BRA2E19");

        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("enviarParaManutencao — deve mudar status para MANUTENCAO")
    void enviarParaManutencao_deveMudarStatus() {
        when(repository.findById(1L)).thenReturn(Optional.of(veiculo));
        when(repository.save(veiculo)).thenReturn(veiculo);

        var resultado = service.enviarParaManutencao(1L);

        assertThat(resultado.getStatus()).isEqualTo(StatusVeiculo.MANUTENCAO);
    }

    @Test
    @DisplayName("marcarDisponivel — deve mudar status para DISPONIVEL")
    void marcarDisponivel_deveMudarStatus() {
        veiculo.setStatus(StatusVeiculo.MANUTENCAO);
        when(repository.findById(1L)).thenReturn(Optional.of(veiculo));
        when(repository.save(veiculo)).thenReturn(veiculo);

        var resultado = service.marcarDisponivel(1L);

        assertThat(resultado.getStatus()).isEqualTo(StatusVeiculo.DISPONIVEL);
    }

    @Test
    @DisplayName("deletar — deve chamar delete no repositório")
    void deletar_deveChamarRepositorio() {
        when(repository.findById(1L)).thenReturn(Optional.of(veiculo));

        service.deletar(1L);

        verify(repository).delete(veiculo);
    }
}