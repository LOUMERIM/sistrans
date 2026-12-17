package com.loumerim.demo.model.enums;

/**
 * Tipo de carga que a tarefa exige.
 * Espelha o TipoUso do veículo para fins de matching:
 *   - CARGA      → veículos CARGA ou MISTO
 *   - PASSAGEIRO → veículos PASSAGEIRO ou MISTO
 *   - MISTA      → exige veículo MISTO (carga + passageiros)
 */
public enum TipoCarga {
    CARGA,
    PASSAGEIRO,
    MISTA
}
