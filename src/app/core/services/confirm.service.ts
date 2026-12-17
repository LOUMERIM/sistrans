import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent, ConfirmData } from '../../shared/components/confirm-dialog/confirm-dialog.component';

/**
 * BUG-04: confirmação estilizada (MatDialog) no lugar do window.confirm().
 * Uso:  if (!await this.confirm.ask({ mensagem: '...' })) return;
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  constructor(private dialog: MatDialog) {}

  ask(data: ConfirmData): Promise<boolean> {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '440px',
      autoFocus: false, // o foco inicial é o botão "Cancelar" (cdkFocusInitial)
      restoreFocus: true,
    });
    return firstValueFrom(ref.afterClosed()).then(v => v === true);
  }
}
