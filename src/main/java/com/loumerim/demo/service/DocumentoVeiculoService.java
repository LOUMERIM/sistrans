package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.DocumentoVeiculoRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.DocumentoVeiculo;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.repository.DocumentoVeiculoRepository;
import com.loumerim.demo.repository.VeiculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DocumentoVeiculoService {

    private final DocumentoVeiculoRepository repository;
    private final VeiculoRepository veiculoRepository;

    @Transactional(readOnly = true)
    public List<DocumentoVeiculo> listarTodos() {
        return repository.findAllWithVeiculo();
    }

    @Transactional(readOnly = true)
    public List<DocumentoVeiculo> listarPorVeiculo(Long veiculoId) {
        return repository.findByVeiculoIdWithVeiculo(veiculoId);
    }

    @Transactional(readOnly = true)
    public List<DocumentoVeiculo> listarVencendoEm(int dias) {
        return repository.findVencendoAte(LocalDate.now().plusDays(dias));
    }

    @SuppressWarnings("null")
    @Transactional
    public DocumentoVeiculo criar(DocumentoVeiculoRequest request) {
        Veiculo veiculo = veiculoRepository.findById(request.veiculoId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Veículo", request.veiculoId()));

        DocumentoVeiculo d = DocumentoVeiculo.builder()
            .veiculo(veiculo)
            .tipoDocumento(request.tipoDocumento())
            .numero(request.numero())
            .dataEmissao(request.dataEmissao())
            .dataVencimento(request.dataVencimento())
            .observacoes(request.observacoes())
            .build();

        return repository.save(d);
    }

    @SuppressWarnings("null")
    @Transactional
    public DocumentoVeiculo atualizar(Long id, DocumentoVeiculoRequest request) {
        DocumentoVeiculo d = repository.findById(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Documento", id));

        if (!d.getVeiculo().getId().equals(request.veiculoId())) {
            Veiculo veiculo = veiculoRepository.findById(request.veiculoId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Veículo", request.veiculoId()));
            d.setVeiculo(veiculo);
        }
        d.setTipoDocumento(request.tipoDocumento());
        d.setNumero(request.numero());
        d.setDataEmissao(request.dataEmissao());
        d.setDataVencimento(request.dataVencimento());
        d.setObservacoes(request.observacoes());
        return repository.save(d);
    }

    @SuppressWarnings("null")
    @Transactional
    public void deletar(Long id) {
        if (!repository.existsById(id)) throw new RecursoNaoEncontradoException("Documento", id);
        repository.deleteById(id);
    }
}