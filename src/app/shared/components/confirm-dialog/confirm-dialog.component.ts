import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

export interface ConfirmData {
  titulo?: string;
  mensagem: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  perigo?: boolean;
}

/**
 * BUG-04: diálogo de confirmação reutilizável (Material), no lugar do
 * window.confirm() nativo. Foco inicial em "Cancelar" (ação segura).
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>
      <mat-icon *ngIf="data.perigo" class="ico-perigo">warning</mat-icon>
      {{ data.titulo || 'Confirmar' }}
    </h2>
    <mat-dialog-content>
      <p style="margin:0; white-space:pre-line">{{ data.mensagem }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button cdkFocusInitial [mat-dialog-close]="false">
        {{ data.textoCancelar || 'Cancelar' }}
      </button>
      <button mat-raised-button [color]="data.perigo ? 'warn' : 'primary'" [mat-dialog-close]="true">
        {{ data.textoConfirmar || 'Confirmar' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .ico-perigo { color: #c62828; vertical-align: middle; margin-right: 6px; }
    mat-dialog-content { min-width: 300px; max-width: 460px; }
  `],
})
export class ConfirmDialogComponent {
  constructor(
    public ref: MatDialogRef<ConfirmDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmData,
  ) {}
}
