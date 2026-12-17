package com.loumerim.demo.dto.response;

import java.math.BigDecimal;

/** Resultado do cálculo de rota (OSRM): KM esperada e ETA em minutos. */
public record RotaResponse(BigDecimal kmEsperada, Integer etaMinutos) {}
