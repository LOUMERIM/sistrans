package com.loumerim.demo.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.loumerim.demo.dto.request.VeiculoRequest;
import com.loumerim.demo.exception.GlobalExceptionHandler;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.security.JwtService;
import com.loumerim.demo.security.TokenDenylist;
import com.loumerim.demo.service.AuditLogService;
import com.loumerim.demo.service.VeiculoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.math.BigDecimal;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(VeiculoController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
@DisplayName("VeiculoController — Testes de Integração Web")
class VeiculoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private VeiculoService service;

    @MockBean
    private JwtService jwtService;

    // SEC-10: o JwtAuthenticationFilter passou a depender do TokenDenylist.
    @MockBean
    private TokenDenylist tokenDenylist;

    @MockBean
    private AuditLogService auditLogService;

    private Veiculo veiculo;

    @BeforeEach
    void setUp() {
        veiculo = Veiculo.builder()
                .id(1L)
                .placa("BRA2E19")
                .modelo("Sprinter 415")
                .marca("Mercedes-Benz")
                .anoFabricacao(2022)
                .tipoUso(TipoUso.CARGA)
                .capacidade(BigDecimal.valueOf(1500.0))
                .status(StatusVeiculo.DISPONIVEL)
                .quilometragemAtual(BigDecimal.valueOf(12450.0))
                .build();
    }

    @Test
    @DisplayName("GET /api/veiculos — deve retornar lista com HTTP 200")
    void listar_deveRetornar200() throws Exception {
        when(service.listarTodos()).thenReturn(List.of(veiculo));

        mockMvc.perform(get("/api/veiculos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].placa").value("BRA2E19"))
                .andExpect(jsonPath("$[0].status").value("DISPONIVEL"));
    }

    @Test
    @DisplayName("GET /api/veiculos/1 — deve retornar veículo com HTTP 200")
    void buscarPorId_deveRetornar200() throws Exception {
        when(service.buscarPorId(1L)).thenReturn(veiculo);

        mockMvc.perform(get("/api/veiculos/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.placa").value("BRA2E19"))
                .andExpect(jsonPath("$.modelo").value("Sprinter 415"));
    }

    @Test
    @DisplayName("GET /api/veiculos/99 — deve retornar HTTP 404 quando não encontrar")
    void buscarPorId_deveRetornar404() throws Exception {
        when(service.buscarPorId(99L))
                .thenThrow(new RecursoNaoEncontradoException("Veículo", 99L));

        mockMvc.perform(get("/api/veiculos/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.mensagem").exists());
    }

    @Test
    @DisplayName("POST /api/veiculos — deve criar veículo com HTTP 201")
    void criar_deveRetornar201() throws Exception {
        var request = new VeiculoRequest(
                "BRA2E19", "Sprinter 415", "Mercedes-Benz",
                2022, TipoUso.CARGA, BigDecimal.valueOf(1500.0), null, null);

        when(service.salvar(any())).thenReturn(veiculo);

        mockMvc.perform(post("/api/veiculos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.placa").value("BRA2E19"));
    }

    @Test
    @DisplayName("POST /api/veiculos — deve retornar HTTP 400 com campos inválidos")
    void criar_deveRetornar400ComCamposInvalidos() throws Exception {
        // Request sem placa e sem tipoUso (campos obrigatórios)
        var requestInvalido = new VeiculoRequest(
                "", "Sprinter", "Mercedes", null, null, BigDecimal.valueOf(-1.0), null, null);

        mockMvc.perform(post("/api/veiculos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(requestInvalido)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.erros").isArray());
    }

    @Test
    @DisplayName("DELETE /api/veiculos/1 — deve retornar HTTP 204")
    void deletar_deveRetornar204() throws Exception {
        doNothing().when(service).deletar(1L);

        mockMvc.perform(delete("/api/veiculos/1"))
                .andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("PATCH /api/veiculos/1/manutencao — deve retornar veículo com status MANUTENCAO")
    void enviarParaManutencao_deveRetornarVeiculoAtualizado() throws Exception {
        veiculo.setStatus(StatusVeiculo.MANUTENCAO);
        when(service.enviarParaManutencao(1L)).thenReturn(veiculo);

        mockMvc.perform(patch("/api/veiculos/1/manutencao"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("MANUTENCAO"));
    }
}