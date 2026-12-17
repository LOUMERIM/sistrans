package com.loumerim.demo.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.NOT_FOUND)
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String recurso, Long id) {
        super(recurso + " não encontrado(a) com id: " + id);
    }
    public RecursoNaoEncontradoException(String recurso, String identificador) {
        super(recurso + " não encontrado(a): " + identificador);
    }
}
