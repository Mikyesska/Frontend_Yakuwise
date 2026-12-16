import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
}

/** Diálogo genérico de confirmación. Se cierra con `true` si el usuario confirma. */
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule],
  // Las acciones van dentro de mat-dialog-content, como en el resto de modales:
  // el estilo global les quita el padding y cuenta con el del contenido.
  template: `
    <p mat-dialog-title class="modal-title">{{ data.title }}</p>
    <mat-dialog-content>
      <p class="confirm-message">{{ data.message }}</p>
      <mat-dialog-actions align="end">
        <button type="button" mat-button [mat-dialog-close]="false" cdkFocusInitial>Cancelar</button>
        <button type="button" mat-button [mat-dialog-close]="true">
          {{ data.confirmLabel || 'Confirmar' }}
        </button>
      </mat-dialog-actions>
    </mat-dialog-content>
  `,
  styles: `
    .confirm-message {
      margin: 0 0 1.25rem;
      line-height: 1.5;
      white-space: pre-line;
    }

  `,
})
export class ConfirmDialogComponent {
  readonly data: ConfirmDialogData = inject(MAT_DIALOG_DATA);
}
