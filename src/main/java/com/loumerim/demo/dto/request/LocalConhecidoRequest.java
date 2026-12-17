package com.loumerim.demo.dto.request;

import java.math.BigDecimal;

/** Cadastro/edição de um local conhecido pelo administrador. */
public record LocalConhecidoRequest(String nome, String apelidos, String tipo, String municipio, String endereco,
                                    BigDecimal latitude, BigDecimal longitude, String precisao, Boolean ativo) {}
