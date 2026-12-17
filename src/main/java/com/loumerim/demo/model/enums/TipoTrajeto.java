package com.loumerim.demo.model.enums;

/**
 * Abrangência da viagem — define a regra de antecedência mínima na solicitação
 * (ver SolicitacaoViagemService.validarAntecedencia): só INTERMUNICIPAL exige
 * antecedência mínima; URBANA pode ser solicitada para qualquer data.
 */
public enum TipoTrajeto {
    URBANA,
    INTERMUNICIPAL
}
