package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.AbastecimentoRequest;
import com.loumerim.demo.dto.request.GastoConsumoRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.GastoConsumo;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.repository.GastoConsumoRepository;
import com.loumerim.demo.repository.MotoristasRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GastoConsumoService {

    private final GastoConsumoRepository repository;
    private final VeiculoService veiculoService;
    private final TarefaTransporteService tarefaService;
    private final MotoristasRepository motoristaRepository;
    private final GeoService geoService;

    @Value("${app.abastecimento.recibo-retencao-dias:90}")
    private int reciboRetencaoDias;

    /**
     * Lista todos os abastecimentos com veículo e tarefa carregados (JOIN FETCH).
     * @Transactional(readOnly = true) mantém a sessão Hibernate aberta para
     * acessar g.getVeiculo().getPlaca() na serialização do DTO.
     */
    @Transactional(readOnly = true)
    public List<GastoConsumo> listarTodos() {
        return repository.findAllWithRelations();
    }

    @Transactional(readOnly = true)
    public GastoConsumo buscarPorId(Long id) {
        return repository.findByIdWithRelations(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Gasto de Consumo", id));
    }

    @Transactional(readOnly = true)
    public List<GastoConsumo> listarPorVeiculo(Long veiculoId) {
        return repository.findByVeiculoIdWithRelations(veiculoId);
    }

    @Transactional(readOnly = true)
    public List<GastoConsumo> listarPorTarefa(Long tarefaId) {
        return repository.findByTarefaIdWithRelations(tarefaId);
    }

    @Transactional
    public GastoConsumo registrar(Long veiculoId, Long tarefaId, GastoConsumoRequest request, MultipartFile recibo) {
        Veiculo veiculo = veiculoService.buscarPorId(veiculoId);

        if (request.valorUnitario() == null && request.valorTotal() == null) {
            throw new IllegalArgumentException("Informe o valor unitário ou o valor total.");
        }

        BigDecimal valorTotal = request.valorUnitario() != null
                ? request.litrosKwh().multiply(request.valorUnitario()).setScale(2, RoundingMode.HALF_UP)
                : request.valorTotal();

        var gasto = GastoConsumo.builder()
                .veiculo(veiculo)
                .tipoCombustivel(request.tipoCombustivel())
                .litrosKwh(request.litrosKwh())
                .valorUnitario(request.valorUnitario())
                .valorTotal(valorTotal)
                .postoLocal(request.postoLocal())
                .dataAbastecimento(request.dataAbastecimento() != null
                        ? request.dataAbastecimento() : LocalDateTime.now())
                .build();

        if (tarefaId != null) {
            gasto.setTarefa(tarefaService.buscarPorId(tarefaId));
        }

        anexarRecibo(gasto, recibo);
        return repository.save(gasto);
    }

    @SuppressWarnings("null")
    @Transactional
    public void deletar(Long id) {
        GastoConsumo gasto = buscarPorId(id);
        repository.delete(gasto);
    }

    // -------------------------------------------------------
    //  Fluxo motorista (abastecimento com recibo)
    // -------------------------------------------------------

    @Transactional(readOnly = true)
    public List<GastoConsumo> listarPeloMotorista(String email) {
        return repository.findByMotoristaEmailWithRelations(email);
    }

    @Transactional(readOnly = true)
    public List<GastoConsumo> listarComRecibo() {
        return repository.findComRecibo();
    }

    /**
     * Motorista registra um abastecimento pro próprio veículo (veiculoAtual),
     * com foto de recibo opcional (best-effort, assim como a geolocalização).
     * O valorTotal é SEMPRE calculado aqui (litrosKwh * valorUnitario) — nunca
     * confia num total vindo do cliente.
     */
    @Transactional
    public GastoConsumo registrarAbastecimentoPeloMotorista(
            String email, AbastecimentoRequest request, MultipartFile recibo) {

        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));

        Veiculo veiculo = motorista.getVeiculoAtual();
        if (veiculo == null && request.veiculoId() != null) {
            veiculo = veiculoService.buscarPorId(request.veiculoId());
        }
        if (veiculo == null) {
            throw new IllegalStateException(
                    "Você não tem veículo atrelado. Peça ao admin para vincular um veículo antes de registrar abastecimentos.");
        }

        BigDecimal valorTotal = request.litrosKwh()
                .multiply(request.valorUnitario())
                .setScale(2, RoundingMode.HALF_UP);

        // Reverse-geocode best-effort: nunca impede o registro do abastecimento.
        String postoLocal = geoService.reverseGeocode(
                request.latitude().doubleValue(), request.longitude().doubleValue());

        var gasto = GastoConsumo.builder()
                .veiculo(veiculo)
                .motorista(motorista)
                .tipoCombustivel(request.tipoCombustivel())
                .litrosKwh(request.litrosKwh())
                .valorUnitario(request.valorUnitario())
                .valorTotal(valorTotal)
                .postoLocal(postoLocal)
                .latitude(request.latitude())
                .longitude(request.longitude())
                .dataAbastecimento(request.dataAbastecimento() != null
                        ? request.dataAbastecimento() : LocalDateTime.now())
                .build();

        if (request.tarefaId() != null) {
            gasto.setTarefa(tarefaService.buscarPorId(request.tarefaId()));
        }

        anexarRecibo(gasto, recibo);
        return repository.save(gasto);
    }

    /** Compartilhado pelos dois fluxos (motorista e admin) — recibo é sempre opcional. */
    private void anexarRecibo(GastoConsumo gasto, MultipartFile recibo) {
        if (recibo == null || recibo.isEmpty()) return;
        try {
            gasto.setReciboImagem(recibo.getBytes());
            gasto.setReciboContentType(recibo.getContentType());
            gasto.setReciboExpiraEm(LocalDate.now().plusDays(reciboRetencaoDias));
        } catch (IOException e) {
            throw new IllegalArgumentException("Não foi possível ler o arquivo do recibo.");
        }
    }

    /** Busca o abastecimento garantindo que ainda tem recibo (senão 404 — ver GlobalExceptionHandler). */
    @Transactional(readOnly = true)
    public GastoConsumo buscarReciboParaExibicao(Long id) {
        GastoConsumo gasto = buscarPorId(id);
        if (gasto.getReciboImagem() == null) {
            throw new RecursoNaoEncontradoException("Recibo de abastecimento", id);
        }
        return gasto;
    }
}
