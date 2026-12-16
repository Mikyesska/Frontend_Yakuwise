import { Component, computed, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { JornadaParametro } from '../../../../shared/interfaces/monitoreos-interface';
import { AlertService } from '../../../../shared/services/alert.service';
import { MonitoreosService } from '../../../../shared/services/monitoreos.service';
import { evaluarMedicion } from '../../../../shared/utils/medicion';

export interface CorrectMeasurementModalData {
  punto: string;
  parametro: JornadaParametro;
}

@Component({
  selector: 'app-correct-measurement-modal-component',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatTooltipModule],
  templateUrl: './correct-measurement-modal-component.html',
  styleUrl: './correct-measurement-modal-component.scss',
})

export class CorrectMeasurementModalComponent {
  readonly data: CorrectMeasurementModalData = inject(MAT_DIALOG_DATA);
  private readonly monitoreosService = inject(MonitoreosService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<CorrectMeasurementModalComponent>);

  readonly registro = this.data.parametro.registro!;
  readonly valor = signal<string>(this.registro.valor);
  readonly motivo = signal<string>('');
  readonly intentado = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly errorServidor = signal<string>('');

  // Se evalúa con los límites vigentes cuando se registró, igual que en el servidor
  readonly evaluacion = computed(() => {
    const { limite_inferior, limite_superior } = this.registro;
    const tieneLimite = limite_inferior !== null || limite_superior !== null;
    return evaluarMedicion(this.valor(), {
      ...this.data.parametro,
      limite: tieneLimite ? { limite_inferior, limite_superior } : null,
    });
  });

  readonly errorValor = computed(() => {
    const { estado, valor, mensaje } = this.evaluacion();
    if (estado === 'vacio') return this.intentado() ? 'Ingrese el valor correcto.' : '';
    if (valor === null) return mensaje;
    if (Number(valor) === Number(this.registro.valor)) {
      return this.intentado() ? 'El valor es igual al ya registrado.' : '';
    }
    return '';
  });
  readonly errorMotivo = computed(() => this.intentado() && !this.motivo().trim() ? 'Indique el motivo de la corrección.' : '');

  onSave(event: Event): void {
    event.preventDefault();
    this.intentado.set(true);
    const valor = this.evaluacion().valor;
    if (this.isSaving() || valor === null || this.errorValor() || this.errorMotivo()) return;

    this.isSaving.set(true);
    this.errorServidor.set('');
    this.monitoreosService.corregir(this.registro.id_monitoreo, { valor, motivo: this.motivo().trim() }).subscribe({
      next: () => {
        this.alertService.success('Medición corregida.', 1500);
        this.dialogRef.close(true);
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        this.errorServidor.set(err.mensajeCompleto || 'No se pudo corregir la medición.');
      }
    });
  }
}
