package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.repository.VeiculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class VeiculoService {

    private final VeiculoRepository repository;

    public List<Veiculo> listarTodos() {
        return repository.findAll();
    }

    public Veiculo buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Veículo", id));
    }

    public List<Veiculo> listarPorStatus(StatusVeiculo status) {
        return repository.findByStatus(status);
    }

    @Transactional
    public Veiculo salvar(Veiculo veiculo) {
        if (repository.existsByPlaca(veiculo.getPlaca())) {
            throw new IllegalArgumentException("Já existe um veículo com a placa: " + veiculo.getPlaca());
        }
        return repository.save(veiculo);
    }

    @Transactional
    public Veiculo atualizar(Long id, Veiculo dadosNovos) {
        Veiculo existente = buscarPorId(id);
        existente.setModelo(dadosNovos.getModelo());
        existente.setMarca(dadosNovos.getMarca());
        existente.setAnoFabricacao(dadosNovos.getAnoFabricacao());
        existente.setTipoUso(dadosNovos.getTipoUso());
        existente.setCapacidade(dadosNovos.getCapacidade());
        existente.setStatus(dadosNovos.getStatus());
        existente.setQuilometragemAtual(dadosNovos.getQuilometragemAtual());
        return repository.save(existente);
    }

    @Transactional
    public void deletar(Long id) {
        Veiculo veiculo = buscarPorId(id);
        repository.delete(veiculo);
    }

    // -------------------------------------------------------
    //  Métodos de negócio
    // -------------------------------------------------------

    @Transactional
    public Veiculo enviarParaManutencao(Long id) {
        Veiculo veiculo = buscarPorId(id);
        veiculo.enviarParaManutencao();
        return repository.save(veiculo);
    }

    @Transactional
    public Veiculo marcarDisponivel(Long id) {
        Veiculo veiculo = buscarPorId(id);
        veiculo.setStatus(StatusVeiculo.DISPONIVEL);
        return repository.save(veiculo);
    }
}
