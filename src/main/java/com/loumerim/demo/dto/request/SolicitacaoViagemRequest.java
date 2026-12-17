package com.loumerim.demo.dto.request;

import com.loumerim.demo.model.enums.TipoTrajeto;
import com.loumerim.demo.model.enums.TipoUso;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Corpo do POST /api/solicitacoes e PUT /api/solicitacoes/{id}/editar.
 *
 * Regras:
 *   - tipoUso CARGA      → kgCarga obrigatório, qtdPassageiros ignorado
 *   - tipoUso PASSAGEIRO → qtdPassageiros obrigatório, kgCarga ignorado
 *   - tipoUso MISTO      → ambos obrigatórios
 *   - tipoTrajeto INTERMUNICIPAL → dataViagem deve ter pelo menos 3 dias de antecedência
 *   - tipoTrajeto URBANA         → sem antecedência mínima
 *   - conduzidoPeloSolicitante = true → documentoSei obrigatório
 *
 * <p>Paradas intermediárias: lista opcional de endereços entre origem e destino.
 * O service impõe um limite máximo (definido em SolicitacaoViagemService.LIMITE_PARADAS)
 * sem expor esse número explicitamente na UI — quando atingido, o botão
 * "Adicionar parada" desaparece.</p>
 */
public record SolicitacaoViagemRequest(

    @NotBlank(message = "Origem é obrigatória")
    @Size(max = 255, message = "Origem deve ter no máximo 255 caracteres")
    String descricaoOrigem,

    @NotBlank(message = "Destino é obrigatório")
    @Size(max = 255, message = "Destino deve ter no máximo 255 caracteres")
    String descricaoDestino,

    @NotNull(message = "Tipo de uso é obrigatório (CARGA, PASSAGEIRO ou MISTO)")
    TipoUso tipoUso,

    @NotNull(message = "Tipo de trajeto é obrigatório (URBANA ou INTERMUNICIPAL)")
    TipoTrajeto tipoTrajeto,

    @Positive(message = "Quantidade de passageiros deve ser maior que zero")
    Integer qtdPassageiros,

    @Positive(message = "KG de carga deve ser maior que zero")
    BigDecimal kgCarga,

    @NotNull(message = "Data da viagem é obrigatória")
    LocalDate dataViagem,

    String observacoes,

    /** Se true, o próprio solicitante vai dirigir — exige documentoSei (ver service). */
    boolean conduzidoPeloSolicitante,

    @Size(max = 60, message = "Documento SEI deve ter no máximo 60 caracteres")
    String documentoSei,

    /** Paradas intermediárias entre origem e destino (opcional, máximo controlado no service). */
    @Valid
    List<ParadaRequest> paradas
) {
}
