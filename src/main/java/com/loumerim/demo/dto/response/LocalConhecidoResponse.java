package com.loumerim.demo.dto.response;

import com.loumerim.demo.model.LocalConhecido;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record LocalConhecidoResponse(Long id, String chave, String nome, String apelidos, String tipo, String municipio,
                                     String endereco, BigDecimal latitude, BigDecimal longitude, String precisao,
                                     String origem, boolean ativo, LocalDateTime atualizadoEm) {
    public static LocalConhecidoResponse de(LocalConhecido l) {
        return new LocalConhecidoResponse(l.getId(), l.getChave(), l.getNome(), l.getApelidos(), l.getTipo(), l.getMunicipio(),
                l.getEndereco(), l.getLatitude(), l.getLongitude(), l.getPrecisao(), l.getOrigem(), l.isAtivo(), l.getAtualizadoEm());
    }
}
