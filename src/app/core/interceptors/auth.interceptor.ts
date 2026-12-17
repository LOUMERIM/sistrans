import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
    constructor(
        private authService: AuthService,
        private router: Router,
        private snack: MatSnackBar,
    ) {}

    intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
        const token = this.authService.token();
        const preparada = token
            ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
            : req;

        return next.handle(preparada).pipe(
            catchError((erro: HttpErrorResponse) => {
                // BUG-01: fluxo único de sessão.
                // 401 = não autenticado (token ausente/expirado/inválido). Só trata
                // como "sessão expirada" se o usuário ESTAVA logado — assim um 401 de
                // credencial errada na própria tela de login não dispara redirect.
                if (erro.status === 401 && this.authService.autenticado()) {
                    this.authService.logout();
                    this.snack.open('Sua sessão expirou. Faça login novamente.', 'OK', {
                        duration: 5000,
                    });
                    if (!this.router.url.startsWith('/login')) {
                        this.router.navigate(['/login']);
                    }
                } else if (erro.status === 403) {
                    // 403 = autenticado, mas sem permissão para a ação (não desloga).
                    this.snack.open('Você não tem permissão para realizar esta ação.', 'OK', {
                        duration: 4000,
                    });
                }
                return throwError(() => erro);
            }),
        );
    }
}
