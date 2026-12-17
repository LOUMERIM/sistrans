package com.loumerim.demo.service;

import com.loumerim.demo.dto.request.MotoristaLoginRequest;
import com.loumerim.demo.dto.response.LoginResponse;
import com.loumerim.demo.exception.CredenciaisInvalidasException;
import com.loumerim.demo.model.enums.StatusMotorista;
import com.loumerim.demo.repository.MotoristasRepository;
import com.loumerim.demo.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Login dos MOTORISTAS: e-mail + senha, sempre local (não passa pelo AD). */
@Service
@RequiredArgsConstructor
public class MotoristaAuthService {

    private final MotoristasRepository motoristasRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public LoginResponse autenticar(MotoristaLoginRequest request) {
        var motorista = motoristasRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(CredenciaisInvalidasException::new);

        if (motorista.getStatus() == StatusMotorista.INATIVO) {
            throw new CredenciaisInvalidasException("Motorista inativo. Procure o administrador.");
        }
        if (!motorista.isContratoVigente()) {
            throw new CredenciaisInvalidasException("Contrato do motorista não está vigente.");
        }

        boolean primeiroAcesso = motorista.getSenha() == null;

        if (!primeiroAcesso) {
            if (request.senha() == null || request.senha().isBlank()
                    || !passwordEncoder.matches(request.senha(), motorista.getSenha())) {
                throw new CredenciaisInvalidasException();
            }
        }

        String token = jwtService.gerarToken(motorista.getEmail(), "MOTORISTA");
        return new LoginResponse(token, "MOTORISTA", motorista.getNome(),
                                 motorista.getEmail(), primeiroAcesso);
    }

    @Transactional
    public void definirSenhaPrimeiroAcesso(String email, String novaSenhaPlana) {
        var motorista = motoristasRepository.findByEmailIgnoreCase(email)
                .orElseThrow(CredenciaisInvalidasException::new);

        if (motorista.getSenha() != null) {
            throw new IllegalStateException(
                "Sua senha já foi definida. Para trocá-la, peça ao administrador para redefini-la.");
        }
        motorista.setSenha(passwordEncoder.encode(novaSenhaPlana));
        motoristasRepository.save(motorista);
    }
}
