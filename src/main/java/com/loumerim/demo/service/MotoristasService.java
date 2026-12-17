package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.AtualizarMeusDadosRequest;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.model.enums.Tipocontrato;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.repository.VeiculoRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MotoristasService {

    private final MotoristasRepository repository;
    private final VeiculoRepository veiculoRepository;
    private final PasswordEncoder passwordEncoder;

    public List<Motoristas> listarTodos() { return repository.findAll(); }

    public List<Motoristas> listarPorStatus(StatusMotorista status) {
        return repository.findByStatus(status);
    }

    public List<Motoristas> listarContratosVigentes() {
        return repository.findContratosVigentes(LocalDate.now());
    }

    public List<Motoristas> listarContratosVencidos() {
        return repository.findContratosVencidos(LocalDate.now());
    }

    public List<Motoristas> listarDisponiveisParaAlocar() {
        return repository.findDisponiveisComContratoAtivo(LocalDate.now()).stream()
                .filter(m -> !m.isCnhVencida())
                .toList();
    }

    public Motoristas buscarPorId(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", id));
    }

    public Motoristas buscarPorEmail(String email) {
        return repository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));
    }

    /** SEC-11 (LGPD art. 18): o motorista corrige os próprios dados de contato. */
    @Transactional
    public Motoristas atualizarMeusDados(String email, AtualizarMeusDadosRequest req) {
        Motoristas m = buscarPorEmail(email);
        if (req.telefone() != null) {
            m.setTelefone(req.telefone().isBlank() ? null : req.telefone().trim());
        }
        if (req.email() != null && !req.email().isBlank()) {
            String novoEmail = req.email().trim();
            repository.findByEmailIgnoreCase(novoEmail).ifPresent(outro -> {
                if (!outro.getId().equals(m.getId())) {
                    throw new IllegalStateException("Este e-mail já está em uso por outro motorista.");
                }
            });
            m.setEmail(novoEmail);
        }
        return repository.save(m);
    }

    /**
     * SEC-11 (LGPD art. 16/18): anonimiza os dados pessoais do motorista,
     * preservando os registros operacionais (viagens) por obrigação legal/retenção.
     * Irreversível. Feito pelo controlador/DPO (SUPER_ADMIN), não pelo próprio titular.
     */
    @Transactional
    public void anonimizar(Long id) {
        Motoristas m = buscarPorId(id);
        m.setNome("Motorista anonimizado");
        m.setCnh("ANON-" + m.getId());
        m.setTelefone(null);
        // E-mail é NOT NULL/UNIQUE (identidade interna) — não pode ficar nulo,
        // recebe um placeholder anonimizado em vez do dado pessoal real.
        m.setEmail("anon-" + m.getId() + "@anonimizado.local");
        m.setSenha(null);
        m.setObservacoes(null);
        m.setRastreadorUniqueId(null);
        m.setStatus(StatusMotorista.INATIVO);
        repository.save(m);
    }

    @Transactional
    public Motoristas salvar(Motoristas motorista) {
        validarTipoContrato(motorista);

        if (repository.existsByEmailIgnoreCase(motorista.getEmail())) {
            throw new IllegalArgumentException("Já existe um motorista com este e-mail: " + motorista.getEmail());
        }
        if (repository.existsByCnh(motorista.getCnh())) {
            throw new IllegalArgumentException("Já existe um motorista com a CNH: " + motorista.getCnh());
        }
        return repository.save(motorista);
    }

    @Transactional
    public Motoristas atualizar(Long id, Motoristas dadosNovos) {
        Motoristas existente = buscarPorId(id);
        if (dadosNovos.getEmail() != null && !dadosNovos.getEmail().equalsIgnoreCase(existente.getEmail())) {
            repository.findByEmailIgnoreCase(dadosNovos.getEmail()).ifPresent(outro -> {
                if (!outro.getId().equals(existente.getId())) {
                    throw new IllegalArgumentException("Já existe um motorista com este e-mail: " + dadosNovos.getEmail());
                }
            });
        }
        existente.setNome(dadosNovos.getNome());
        existente.setTelefone(dadosNovos.getTelefone());
        existente.setEmail(dadosNovos.getEmail());
        existente.setCategoriaCnh(dadosNovos.getCategoriaCnh());
        existente.setValidadeCnh(dadosNovos.getValidadeCnh());
        existente.setTipoContrato(dadosNovos.getTipoContrato());
        existente.setObservacoes(dadosNovos.getObservacoes());

        boolean efetivo = dadosNovos.getTipoContrato() == Tipocontrato.EFETIVO;
        existente.setDataInicioContrato(dadosNovos.getDataInicioContrato());
        existente.setDataFimContrato(efetivo ? null : dadosNovos.getDataFimContrato());

        return repository.save(existente);
    }

    private void validarTipoContrato(Motoristas motorista) {
        if (motorista.getTipoContrato() == Tipocontrato.TEMPORARIO
            && motorista.getDataInicioContrato() == null) {
            throw new IllegalArgumentException("Data de início é obrigatória para motoristas temporários.");
        }
    }

    @Transactional
    public Motoristas atrelarVeiculo(Long motoristaId, Long veiculoId) {
        Motoristas motorista = buscarPorId(motoristaId);
        Veiculo veiculo = veiculoRepository.findById(veiculoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Veículo", veiculoId));
        motorista.atrelarVeiculo(veiculo);
        return repository.save(motorista);
    }

    @Transactional
    public Motoristas desatrelarVeiculo(Long motoristaId) {
        Motoristas motorista = buscarPorId(motoristaId);
        motorista.desatrelarVeiculo();
        return repository.save(motorista);
    }

    @Transactional
    public Motoristas inativar(Long id) {
        Motoristas motorista = buscarPorId(id);
        if (motorista.getStatus() == StatusMotorista.EM_ROTA) {
            throw new IllegalStateException("Não é possível inativar um motorista que está EM_ROTA.");
        }
        motorista.inativar();
        return repository.save(motorista);
    }

    @Transactional
    public Motoristas ativar(Long id) {
        Motoristas motorista = buscarPorId(id);
        if (motorista.getStatus() != StatusMotorista.INATIVO) {
            throw new IllegalStateException("Só é possível ativar um motorista que está INATIVO. Status atual: " + motorista.getStatus());
        }
        motorista.ativar();
        return repository.save(motorista);
    }

    @Transactional
    public Motoristas definirSenha(Long id, String novaSenhaPlana) {
        Motoristas motorista = buscarPorId(id);
        motorista.setSenha(passwordEncoder.encode(novaSenhaPlana));
        return repository.save(motorista);
    }

    @Transactional
    public void deletar(Long id) {
        Motoristas motorista = buscarPorId(id);
        if (motorista.getStatus() == StatusMotorista.EM_ROTA) {
            throw new IllegalStateException("Não é possível excluir um motorista que está EM_ROTA.");
        }
        repository.delete(motorista);
    }
}
