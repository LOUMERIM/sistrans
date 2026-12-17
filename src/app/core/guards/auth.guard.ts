import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Role } from '../models/auth.model';

// Fábrica de guarda: use assim nas rotas —  canActivate: [authGuard(['ADMIN', 'SUPER_ADMIN'])]

export function authGuard(rolesPermitidas: Role[]): CanActivateFn {
    return () => {
        const authService = inject(AuthService);
        const router = inject(Router);

        if (!authService.autenticado()) {
            router.navigate(['/login']);
            return false;
        }

        const role = authService.role();
        if (!role || !rolesPermitidas.includes(role)) {
            // Autenticado, mas tentando entrar numa área que não é a dele.
            router.navigate([authService.rotaInicial()]);
            return false;
        }

        return true;
    };
}

// Bloqueia a área do motorista até ele definir a senha no primeiro acesso.

export function primeiroAcessoGuard(): CanActivateFn {
    return () => {
        const authService = inject(AuthService);
        const router = inject(Router);

        if (authService.role() === 'MOTORISTA' && authService.primeiroAcesso()) {
            router.navigate(['/motorista/primeiro-acesso']);
            return false;
        }
        return true;
    };
}