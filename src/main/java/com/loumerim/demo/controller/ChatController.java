package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.MensagemChatRequest;
import com.loumerim.demo.dto.response.ConversaChatResponse;
import com.loumerim.demo.dto.response.MensagemChatResponse;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.enums.AcaoAudit;
import com.loumerim.demo.model.enums.EntidadeAudit;
import com.loumerim.demo.model.enums.RemetenteChat;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.service.AuditLogService;
import com.loumerim.demo.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Chat entre o setor de transporte (admin) e o motorista de uma viagem.
 *
 * A conversa é identificada pela viagem (tarefaId). O acesso do motorista é
 * limitado às viagens dele pelo mesmo guard usado em /api/tarefas.
 */
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService service;
    private final MotoristasRepository motoristaRepository;
    private final AuditLogService auditLogService;

    // -------------------------------------------------------
    //  ADMIN
    // -------------------------------------------------------

    /** Viagens ativas com motorista — as conversas disponíveis para o admin. */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/conversas")
    public ResponseEntity<List<ConversaChatResponse>> conversas() {
        var lista = service.listarConversasAdmin().stream()
                .map(c -> ConversaChatResponse.from(c.tarefa(), c.ultimaMensagem(), c.naoLidas()))
                .toList();
        return ResponseEntity.ok(lista);
    }

    /** Badge do menu: mensagens de motoristas ainda não lidas. */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @GetMapping("/nao-lidas/count")
    public ResponseEntity<Long> contarNaoLidasAdmin() {
        return ResponseEntity.ok(service.contarNaoLidasAdmin());
    }

    // -------------------------------------------------------
    //  MOTORISTA
    // -------------------------------------------------------

    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/minhas-conversas")
    public ResponseEntity<List<ConversaChatResponse>> minhasConversas(Authentication authentication) {
        var lista = service.listarConversasMotorista(authentication.getName()).stream()
                .map(c -> ConversaChatResponse.from(c.tarefa(), c.ultimaMensagem(), c.naoLidas()))
                .toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasRole('MOTORISTA')")
    @GetMapping("/minhas-conversas/nao-lidas/count")
    public ResponseEntity<Long> contarNaoLidasMotorista(Authentication authentication) {
        return ResponseEntity.ok(service.contarNaoLidasMotorista(authentication.getName()));
    }

    // -------------------------------------------------------
    //  Conversa (os dois lados)
    // -------------------------------------------------------

    /**
     * Detalhe da conversa aberta — inclui o telefone do motorista, que não vai
     * na listagem. Registrado na auditoria junto com a leitura das mensagens.
     */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/tarefas/{tarefaId}/conversa")
    public ResponseEntity<ConversaChatResponse> conversa(
            Authentication authentication,
            @PathVariable Long tarefaId) {
        RemetenteChat lado = ladoDe(authentication);
        var c = service.buscarConversa(tarefaId, lado);
        return ResponseEntity.ok(ConversaChatResponse.comContato(c.tarefa(), c.ultimaMensagem(), c.naoLidas()));
    }

    /** Histórico da conversa. Abrir a conversa marca como lidas as mensagens do outro lado. */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/tarefas/{tarefaId}/mensagens")
    public ResponseEntity<List<MensagemChatResponse>> mensagens(
            Authentication authentication,
            @PathVariable Long tarefaId) {

        RemetenteChat lado = ladoDe(authentication);
        var lista = service.listarMensagens(tarefaId, lado).stream()
                .map(MensagemChatResponse::from).toList();

        // Conversa de viagem contém dado pessoal de terceiro; qualquer admin pode abrir
        // qualquer conversa, então fica o rastro de quem leu o quê (LGPD, art. 37).
        // Só o ADMIN é auditado: o motorista lendo a própria conversa não é acesso de terceiro.
        if (lado == RemetenteChat.ADMIN) {
            auditLogService.registrar(
                    authentication.getName(),
                    papelDe(authentication),
                    AcaoAudit.READ,
                    EntidadeAudit.CHAT,
                    String.valueOf(tarefaId),
                    "Abriu a conversa da viagem " + tarefaId + " (" + lista.size() + " mensagem(ns))."
            );
        }
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN') or @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @PostMapping("/tarefas/{tarefaId}/mensagens")
    public ResponseEntity<MensagemChatResponse> enviar(
            Authentication authentication,
            @PathVariable Long tarefaId,
            @Valid @RequestBody MensagemChatRequest request) {

        RemetenteChat lado = ladoDe(authentication);
        String nome = lado == RemetenteChat.ADMIN
                ? service.nomeExibicaoAdmin(authentication.getName())
                : nomeMotorista(authentication.getName());

        var salvo = service.enviar(tarefaId, lado, nome, request.conteudo());
        return ResponseEntity.status(HttpStatus.CREATED).body(MensagemChatResponse.from(salvo));
    }

    /**
     * Tarja uma mensagem que contenha dado sensível ou de terceiro
     * O conteúdo original é substituído e não é recuperável; a linha permanece
     * para não abrir buraco na conversa.
     */
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    @PatchMapping("/mensagens/{mensagemId}/redigir")
    public ResponseEntity<MensagemChatResponse> redigir(
            Authentication authentication,
            @PathVariable Long mensagemId) {

        var m = service.redigir(mensagemId, authentication.getName());

        auditLogService.registrar(
                authentication.getName(),
                papelDe(authentication),
                AcaoAudit.REDACT,
                EntidadeAudit.CHAT,
                String.valueOf(mensagemId),
                "Tarjou a mensagem " + mensagemId + " da viagem "
                        + (m.getTarefa() != null ? m.getTarefa().getId() : "?") + "."
        );
        return ResponseEntity.ok(MensagemChatResponse.from(m));
    }

    // -------------------------------------------------------
    //  Apoio
    // -------------------------------------------------------

    /** Descobre de que lado da conversa está quem chamou o endpoint. */
    private RemetenteChat ladoDe(Authentication authentication) {
        boolean ehMotorista = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_MOTORISTA".equals(a.getAuthority()));
        return ehMotorista ? RemetenteChat.MOTORISTA : RemetenteChat.ADMIN;
    }

    /** Papel do usuário como string, para a coluna "role" da auditoria. */
    private String papelDe(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .map(a -> a.getAuthority().replaceFirst("^ROLE_", ""))
                .findFirst()
                .orElse(null);
    }

    private String nomeMotorista(String email) {
        return motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email))
                .getNome();
    }
}