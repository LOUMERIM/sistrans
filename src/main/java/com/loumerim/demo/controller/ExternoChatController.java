package com.loumerim.demo.controller;

import com.loumerim.demo.dto.request.MensagemChatRequest;
import com.loumerim.demo.dto.response.ConversaChatResponse;
import com.loumerim.demo.dto.response.MensagemChatResponse;
import com.loumerim.demo.exception.RecursoNaoEncontradoException;
import com.loumerim.demo.model.enums.RemetenteChat;
import com.loumerim.demo.repository.MotoristasRepository;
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
 * Chat sob /api/externo — namespace dedicado ao app do motorista. Reaproveita
 * ChatService (mesma lógica de /api/chat, usado pelo admin e pelo motorista
 * via web) — aqui só o lado motorista, sempre gated por hasRole('MOTORISTA')
 * na classe, sem o "ou ADMIN" que /api/chat tem.
 */
@RestController
@RequestMapping("/api/externo/chat")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MOTORISTA')")
public class ExternoChatController {

    private final ChatService service;
    private final MotoristasRepository motoristaRepository;

    @GetMapping("/minhas-conversas")
    public ResponseEntity<List<ConversaChatResponse>> minhasConversas(Authentication authentication) {
        var lista = service.listarConversasMotorista(authentication.getName()).stream()
                .map(c -> ConversaChatResponse.from(c.tarefa(), c.ultimaMensagem(), c.naoLidas()))
                .toList();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/minhas-conversas/nao-lidas/count")
    public ResponseEntity<Long> contarNaoLidas(Authentication authentication) {
        return ResponseEntity.ok(service.contarNaoLidasMotorista(authentication.getName()));
    }

    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/tarefas/{tarefaId}/conversa")
    public ResponseEntity<ConversaChatResponse> conversa(@PathVariable Long tarefaId) {
        var c = service.buscarConversa(tarefaId, RemetenteChat.MOTORISTA);
        return ResponseEntity.ok(ConversaChatResponse.comContato(c.tarefa(), c.ultimaMensagem(), c.naoLidas()));
    }

    /** Histórico da conversa — abrir marca como lidas as mensagens do admin. */
    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @GetMapping("/tarefas/{tarefaId}/mensagens")
    public ResponseEntity<List<MensagemChatResponse>> mensagens(@PathVariable Long tarefaId) {
        var lista = service.listarMensagens(tarefaId, RemetenteChat.MOTORISTA).stream()
                .map(MensagemChatResponse::from).toList();
        return ResponseEntity.ok(lista);
    }

    @PreAuthorize("hasRole('MOTORISTA') and @tarefaaccessguard.ehDoMotorista(#tarefaId, authentication)")
    @PostMapping("/tarefas/{tarefaId}/mensagens")
    public ResponseEntity<MensagemChatResponse> enviar(
            Authentication authentication,
            @PathVariable Long tarefaId,
            @Valid @RequestBody MensagemChatRequest request) {
        var salvo = service.enviar(tarefaId, RemetenteChat.MOTORISTA, nomeMotorista(authentication.getName()), request.conteudo());
        return ResponseEntity.status(HttpStatus.CREATED).body(MensagemChatResponse.from(salvo));
    }

    private String nomeMotorista(String email) {
        return motoristaRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Motorista", email))
                .getNome();
    }
}
