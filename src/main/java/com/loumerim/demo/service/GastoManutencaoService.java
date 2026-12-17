package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.GastoManutencao;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.repository.GastoManutencaoRepository;
import com.loumerim.demo.repository.MotoristasRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GastoManutencaoService {

    private final GastoManutencaoRepository repository;
    private final VeiculoService veiculoService;
    private final MotoristasRepository motoristaRepository;

    /**
     * Lista todas as manutenções com veículo carregado (JOIN FETCH).
     * @Transactional(readOnly = true) mantém a sessão Hibernate aberta para
     * acessar g.getVeiculo().getPlaca() na serialização do DTO.
     */
    @Transactional(readOnly = true)
    public List<GastoManutencao> listarTodos() {
        return repository.findAllWithVeiculo();
    }

    @Transactional(readOnly = true)
    public GastoManutencao buscarPorId(Long id) {
        return repository.findByIdWithVeiculo(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Gasto de Manutenção", id));
    }

    @Transactional(readOnly = true)
    public List<GastoManutencao> listarPorVeiculo(Long veiculoId) {
        return repository.findByVeiculoIdWithVeiculo(veiculoId);
    }

    @Transactional
    public GastoManutencao registrar(Long veiculoId, GastoManutencao gasto) {
        Veiculo veiculo = veiculoService.buscarPorId(veiculoId);

        gasto.setVeiculo(veiculo);
        if (gasto.getKmNaManutencao() == null) {
            gasto.setKmNaManutencao(veiculo.getQuilometragemAtual());
        }

        veiculo.enviarParaManutencao();

        return repository.save(gasto);
    }

    /**
     * Registra uma manutenção SEM mudar o status do veículo. Usado na importação de planilhas: importar o histórico
     * não deve bloquear a frota inteira (o {@link #registrar} manda o veículo para a oficina).
     */
    @Transactional
    public GastoManutencao registrarHistorico(Long veiculoId, GastoManutencao gasto) {
        Veiculo veiculo = veiculoService.buscarPorId(veiculoId);
        gasto.setVeiculo(veiculo);
        if (gasto.getKmNaManutencao() == null) {
            gasto.setKmNaManutencao(veiculo.getQuilometragemAtual());
        }
        return repository.save(gasto);
    }

    @Transactional
    public GastoManutencao registrarPeloMotorista(String email, GastoManutencao gasto) {
        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));
        Veiculo veiculo = motorista.getVeiculoAtual();
        if (veiculo == null) {
            throw new IllegalStateException(
                "Você não tem veículo atrelado. Peça ao admin para vincular um veículo antes de registrar manutenções.");
        }

        gasto.setVeiculo(veiculo);
        if (gasto.getKmNaManutencao() == null) {
            gasto.setKmNaManutencao(veiculo.getQuilometragemAtual());
        }
        veiculo.enviarParaManutencao();

        return repository.save(gasto);
    }

    @Transactional(readOnly = true)
    public List<GastoManutencao> listarPeloMotorista(String email) {
        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));
        Veiculo veiculo = motorista.getVeiculoAtual();
        if (veiculo == null) {
            return List.of();
        }
        return repository.findByVeiculoIdWithVeiculo(veiculo.getId());
    }

    @SuppressWarnings("null")
    @Transactional
    public void deletar(Long id) {
        GastoManutencao gasto = buscarPorId(id);
        repository.delete(gasto);
    }
}
