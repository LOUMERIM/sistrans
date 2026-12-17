package com.loumerim.demo.dto.request;

import java.math.BigDecimal;

public record ConcluirTarefaRequest(
    BigDecimal kmFinalOdometro,
    BigDecimal kmRodada
) {}
