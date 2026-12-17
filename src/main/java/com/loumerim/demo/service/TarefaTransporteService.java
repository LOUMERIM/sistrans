package com.loumerim.demo.service;

import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.Motoristas;
import com.loumerim.demo.model.TarefaTransporte;
import com.loumerim.demo.model.Veiculo;
import com.loumerim.demo.model.enums.StatusTarefa;
import com.loumerim.demo.model.enums.StatusVeiculo;
import com.loumerim.demo.model.enums.TipoUso;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.repository.TarefaTransporteRepository;
import com.loumerim.demo.repository.VeiculoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TarefaTransporteService {

    private final TarefaTransporteRepository repository;
    private final MotoristasRepository motoristaRepository;
    private final VeiculoRepository veiculoRepository;
    private final SolicitacaoViagemService solicitacaoViagemService;
    private final RastreamentoService rastreamentoService;

    public List<TarefaTransporte> listarTodos() { return repository.findAllWithRelations(); }

    public TarefaTransporte buscarPorId(Long id) {
        return repository.findByIdWithRelations(id).orElseThrow(() -> new RecursoNaoEncontradoException("Tarefa", id));
    }

    public List<TarefaTransporte> listarPorStatus(StatusTarefa status) {
        return repository.findByStatusTarefaWithRelations(status);
    }

    public List<TarefaTransporte> listarPorVeiculo(Long veiculoId) {
        return repository.findByVeiculoIdWithRelations(veiculoId);
    }

    public List<TarefaTransporte> listarMinhas(String email) {
        Motoristas motorista = motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email));
        return repository.findByMotoristaIdWithRelations(motorista.getId());
    }

    @Transactional
    public TarefaTransporte criar(TarefaTransporte tarefa, Long motoristaId, Long veiculoId, Long solicitacaoId) {
        if (tarefa.getTipoUso() == null) {
            throw new IllegalArgumentException("Tipo de uso é obrigatório (CARGA, PASSAGEIRO ou MISTO).");
        }

        if (motoristaId != null) {
            Motoristas motorista = motoristaRepository.findById(motoristaId)
                    .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", motoristaId));
            validarMotoristaParaAlocacao(motorista);
            tarefa.setMotorista(motorista);
        }

        if (veiculoId != null) {
            Veiculo veiculo = veiculoRepository.findById(veiculoId)
                    .orElseThrow(() -> new RecursoNaoEncontradoException("Veículo", veiculoId));
            if (!isCompativel(tarefa.getTipoUso(), veiculo.getTipoUso())) {
                throw new IllegalStateException("Veículo (" + veiculo.getTipoUso() + ") não é compatível com o tipo de uso da tarefa (" + tarefa.getTipoUso() + ").");
            }
            tarefa.setVeiculo(veiculo);
        }

        boolean imediata = tarefa.getDataAgendada() == null || tarefa.getDataAgendada().equals(LocalDate.now());

        if (imediata) {
            if (tarefa.getMotorista() == null) throw new IllegalStateException("Tarefa imediata exige um motorista selecionado.");
            if (tarefa.getVeiculo() == null) throw new IllegalStateException("Tarefa imediata exige um veículo selecionado.");
            tarefa.setStatusTarefa(StatusTarefa.EM_ANDAMENTO);
            tarefa.setDataInicio(java.time.LocalDateTime.now());
            tarefa.setKmInicioOdometro(tarefa.getVeiculo().getQuilometragemAtual());
            tarefa.getMotorista().iniciarRota();
            tarefa.getVeiculo().iniciarTarefa();
        } else {
            tarefa.setStatusTarefa(StatusTarefa.AGENDADA);
        }

        TarefaTransporte salva = repository.save(tarefa);

        // Linka de volta à solicitação de viagem que originou essa tarefa (se houver).
        // Sem isso, uma edição futura da solicitação nunca sabe que já existe uma tarefa
        // e sempre cai no fluxo de "criar nova" em vez de "atualizar a existente".
        if (solicitacaoId != null) {
            solicitacaoViagemService.vincularTarefa(solicitacaoId, salva);
        }

        return salva;
    }

    private boolean isCompativel(TipoUso tipoTarefa, TipoUso tipoVeiculo) {
        if (tipoTarefa == null || tipoVeiculo == null) return false;
        if (tipoTarefa == TipoUso.MISTO) return tipoVeiculo == TipoUso.MISTO;
        if (tipoVeiculo == TipoUso.MISTO) return true;
        return tipoTarefa == tipoVeiculo;
    }

    @Transactional
    public TarefaTransporte iniciar(Long id) {
        TarefaTransporte tarefa = buscarPorId(id);
        if (tarefa.getStatusTarefa() != StatusTarefa.AGENDADA) {
            throw new IllegalStateException("Só é possível iniciar tarefas com status AGENDADA.");
        }
        if (tarefa.getMotorista() == null) throw new IllegalStateException("Nenhum motorista atribuído a esta tarefa.");
        if (tarefa.getMotorista().isCnhVencida()) throw new IllegalStateException("CNH do motorista " + tarefa.getMotorista().getNome() + " está vencida.");
        if (tarefa.getVeiculo() == null) throw new IllegalStateException("Nenhum veículo vinculado a esta tarefa.");
        tarefa.iniciar();
        tarefa.setKmInicioOdometro(tarefa.getVeiculo().getQuilometragemAtual());
        tarefa.getMotorista().iniciarRota();
        tarefa.getVeiculo().iniciarTarefa();
        return repository.save(tarefa);
    }

    @Transactional
    public TarefaTransporte concluir(Long id, BigDecimal kmFinalOdometro, BigDecimal kmRodadaManual) {
        TarefaTransporte tarefa = buscarPorId(id);
        if (tarefa.getStatusTarefa() != StatusTarefa.EM_ANDAMENTO) {
            throw new IllegalStateException("Só é possível concluir tarefas EM_ANDAMENTO.");
        }
        // BUG-05: não faz sentido uma viagem CONCLUÍDA sem motorista atribuído.
        if (tarefa.getMotorista() == null) {
            throw new IllegalStateException("Não é possível concluir uma viagem sem motorista atribuído.");
        }

        BigDecimal kmRodadaCalculada;

        if (kmFinalOdometro != null) {
            if (tarefa.getKmInicioOdometro() == null) {
                tarefa.setKmInicioOdometro(tarefa.getVeiculo() != null ? tarefa.getVeiculo().getQuilometragemAtual() : BigDecimal.ZERO);
            }
            kmRodadaCalculada = kmFinalOdometro.subtract(tarefa.getKmInicioOdometro());
            if (kmRodadaCalculada.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalStateException("KM final do odômetro (" + kmFinalOdometro + ") é menor que o KM inicial (" + tarefa.getKmInicioOdometro() + ").");
            }
            tarefa.setKmFinalOdometro(kmFinalOdometro);
        } else if (kmRodadaManual != null) {
            kmRodadaCalculada = kmRodadaManual;
        } else {
            throw new IllegalStateException("Informe o KM final do odômetro ou o KM rodada.");
        }

        if (tarefa.getMotorista() != null) tarefa.getMotorista().finalizarRota();
        if (tarefa.getVeiculo() != null) tarefa.getVeiculo().concluirTarefa(kmRodadaCalculada);
        tarefa.concluir(kmRodadaCalculada);
        TarefaTransporte salva = repository.save(tarefa);

        // Snapshot da rota percorrida (Traccar → banco). Resiliente: nunca quebra a conclusão.
        rastreamentoService.persistirRotaDaViagem(salva);
        return salva;
    }

    @Transactional
    public TarefaTransporte cancelar(Long id, String motivo) {
        TarefaTransporte tarefa = buscarPorId(id);
        if (tarefa.getStatusTarefa() == StatusTarefa.CONCLUIDA) {
            throw new IllegalStateException("Não é possível cancelar uma tarefa já concluída.");
        }
        if (tarefa.getStatusTarefa() == StatusTarefa.EM_ANDAMENTO) {
            if (tarefa.getVeiculo() != null) {
                tarefa.getVeiculo().setStatus(StatusVeiculo.DISPONIVEL);
            }
            if (tarefa.getMotorista() != null) {
                tarefa.getMotorista().finalizarRota();
            }
        }
        tarefa.cancelar(motivo);
        return repository.save(tarefa);
    }

    @Transactional
    public TarefaTransporte atribuirMotorista(Long tarefaId, Long motoristaId) {
        TarefaTransporte tarefa = buscarPorId(tarefaId);
        if (tarefa.getStatusTarefa() == StatusTarefa.CONCLUIDA || tarefa.getStatusTarefa() == StatusTarefa.CANCELADA) {
            throw new IllegalStateException("Não é possível atribuir motorista a tarefa concluída/cancelada.");
        }
        Motoristas motorista = motoristaRepository.findById(motoristaId)
                .orElseThrow(() -> new IllegalArgumentException("Motorista não encontrado."));
        validarMotoristaParaAlocacao(motorista);
        tarefa.setMotorista(motorista);
        return repository.save(tarefa);
    }

    private void validarMotoristaParaAlocacao(Motoristas motorista) {
        if (motorista.getStatus() != com.loumerim.demo.model.enums.StatusMotorista.DISPONIVEL) {
            throw new IllegalStateException("Motorista " + motorista.getNome() + " não está disponível.");
        }
        if (!motorista.isContratoVigente()) {
            throw new IllegalStateException("Motorista " + motorista.getNome() + " está com contrato encerrado/não iniciado.");
        }
        if (motorista.isCnhVencida()) {
            throw new IllegalStateException("CNH do motorista " + motorista.getNome() + " está vencida.");
        }
    }

    @Transactional
    public TarefaTransporte removerMotorista(Long tarefaId) {
        TarefaTransporte tarefa = buscarPorId(tarefaId);
        if (tarefa.getStatusTarefa() == StatusTarefa.EM_ANDAMENTO) {
            throw new IllegalStateException("Não é possível remover motorista de tarefa em andamento.");
        }
        tarefa.setMotorista(null);
        tarefa.setVeiculo(null);
        return repository.save(tarefa);
    }

    @Transactional
    public TarefaTransporte atribuirVeiculo(Long tarefaId, Long veiculoId) {
        TarefaTransporte tarefa = buscarPorId(tarefaId);
        if (tarefa.getStatusTarefa() == StatusTarefa.CONCLUIDA || tarefa.getStatusTarefa() == StatusTarefa.CANCELADA) {
            throw new IllegalStateException("Não é possível atribuir veículo a tarefa concluída/cancelada.");
        }
        Veiculo veiculo = veiculoRepository.findById(veiculoId)
                .orElseThrow(() -> new IllegalArgumentException("Veículo não encontrado."));
        if (veiculo.getStatus() != StatusVeiculo.DISPONIVEL) {
            throw new IllegalStateException("Veículo " + veiculo.getPlaca() + " não está disponível.");
        }
        if (!isCompativel(tarefa.getTipoUso(), veiculo.getTipoUso())) {
            throw new IllegalStateException("Veículo (" + veiculo.getTipoUso() + ") não é compatível com o tipo de uso da tarefa (" + tarefa.getTipoUso() + ").");
        }
        tarefa.setVeiculo(veiculo);
        return repository.save(tarefa);
    }

    @Transactional
    public TarefaTransporte removerVeiculo(Long tarefaId) {
        TarefaTransporte tarefa = buscarPorId(tarefaId);
        if (tarefa.getStatusTarefa() == StatusTarefa.EM_ANDAMENTO) {
            throw new IllegalStateException("Não é possível remover veículo de tarefa em andamento.");
        }
        tarefa.setVeiculo(null);
        return repository.save(tarefa);
    }

    /**
     * Atualiza origem/destino/tipo/data de uma tarefa existente.
     * Usado quando o admin aceita a edição de uma solicitação que já tem tarefa vinculada.
     */
    @Transactional
    public TarefaTransporte atualizarDadosTarefa(Long tarefaId, String origem, String destino,
                                                    com.loumerim.demo.model.enums.TipoUso tipoUso,
                                                    java.time.LocalDate dataAgendada) {
        TarefaTransporte tarefa = buscarPorId(tarefaId);
        if (origem != null) tarefa.setDescricaoOrigem(origem);
        if (destino != null) tarefa.setDescricaoDestino(destino);
        if (tipoUso != null) tarefa.setTipoUso(tipoUso);
        if (dataAgendada != null) tarefa.setDataAgendada(dataAgendada);
        return repository.save(tarefa);
    }
}