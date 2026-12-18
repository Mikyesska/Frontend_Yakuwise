import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Foto } from '../../interfaces/fotos-interface';

export interface VisorFotosData {
  titulo: string;
  fotos: Foto[];
  indice?: number;
  /** Muestra "Quitar foto": el visor se cierra con { quitar: índice }. */
  puedeQuitar?: boolean;
}

export interface VisorFotosResultado {
  quitar: number;
}

/** Muestra las fotos en grande, con flechas para pasar de una a otra. */
@Component({
  selector: 'app-visor-fotos',
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatTooltipModule],
  host: {
    '(document:keydown.arrowleft)': 'mover(-1)',
    '(document:keydown.arrowright)': 'mover(1)',
  },
  template: `
    <p mat-dialog-title class="modal-title">
      {{ data.titulo }}
      <button mat-icon-button class="close-button" matTooltip="Cerrar" mat-dialog-close>
        <mat-icon>close</mat-icon>
      </button>
    </p>
    <mat-dialog-content>
      <div class="visor">
        @if (data.fotos.length > 1) {
          <button type="button" mat-icon-button class="nav prev" aria-label="Foto anterior" (click)="mover(-1)">
            <mat-icon>chevron_left</mat-icon>
          </button>
        }
        <img [src]="actual().url" [alt]="'Foto ' + (indice() + 1) + ' de ' + data.fotos.length" />
        @if (data.fotos.length > 1) {
          <button type="button" mat-icon-button class="nav next" aria-label="Foto siguiente" (click)="mover(1)">
            <mat-icon>chevron_right</mat-icon>
          </button>
        }
      </div>
      <div class="pie">
        <span class="contador">
          @if (data.fotos.length > 1) { {{ indice() + 1 }} de {{ data.fotos.length }} }
        </span>
        <span class="acciones">
          @if (data.puedeQuitar) {
            <button type="button" mat-button class="quitar" (click)="quitar()">
              <mat-icon>delete</mat-icon> Quitar foto
            </button>
          }
          <a mat-button [href]="actual().url" target="_blank" rel="noopener">
            <mat-icon>open_in_new</mat-icon> Abrir original
          </a>
        </span>
      </div>
    </mat-dialog-content>
  `,
  styles: `
    .visor {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #111;
      border-radius: 0.5rem;
      min-height: 12rem;
    }

    img {
      display: block;
      max-width: 100%;
      max-height: 70vh;
      object-fit: contain;
    }

    .nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      background: rgb(255 255 255 / 85%);
    }

    .prev { left: 0.5rem; }
    .next { right: 0.5rem; }

    .pie {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }

    .contador { color: #5f6b7a; }
    .acciones { display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .quitar { color: hsl(357, 64%, 48%); }
  `,
})
export class VisorFotosComponent {
  readonly data: VisorFotosData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<VisorFotosComponent, VisorFotosResultado>);

  readonly indice = signal(Math.min(this.data.indice ?? 0, this.data.fotos.length - 1));
  readonly actual = computed(() => this.data.fotos[this.indice()]);

  mover(paso: number): void {
    const total = this.data.fotos.length;
    this.indice.update(i => (i + paso + total) % total);
  }

  quitar(): void {
    this.dialogRef.close({ quitar: this.indice() });
  }
}
