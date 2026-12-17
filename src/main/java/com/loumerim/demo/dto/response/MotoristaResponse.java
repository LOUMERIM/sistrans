package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.enums.CategoriaCNH;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.Tipocontrato;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record MotoristaResponse(
        Long id,
        String nome,
        String cnh,
        CategoriaCNH categoriaCnh,
        LocalDate validadeCnh,
        boolean cnhVencida,
        String telefone,
        String email,
        StatusMotorista status,
        Tipocontrato tipoContrato,
        LocalDate dataInicioContrato,
        LocalDate dataFimContrato,
        boolean contratoVigente,
        Long veiculoId,
        String placaVeiculo,
        String modeloVeiculo,
        StatusVeiculo statusVeiculo,
        String observacoes,
        LocalDateTime createdAt
) {
    public static MotoristaResponse from(Motoristas m) {
        var veiculo = m.getVeiculoAtual();
        return new MotoristaResponse(
                m.getId(),
                m.getNome(),
                m.getCnh(),
                m.getCategoriaCnh(),
                m.getValidadeCnh(),
                m.isCnhVencida(),
                m.getTelefone(),
                m.getEmail(),
                m.getStatus(),
                m.getTipoContrato(),
                m.getDataInicioContrato(),
                m.getDataFimContrato(),
                m.isContratoVigente(),
                veiculo != null ? veiculo.getId() : null,
                veiculo != null ? veiculo.getPlaca() : null,
                veiculo != null ? veiculo.getModelo() : null,
                veiculo != null ? veiculo.getStatus() : null,
                m.getObservacoes(),
                m.getCreatedAt()
        );
    }
}
