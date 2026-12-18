import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { concat, Observable, tap, toArray } from 'rxjs';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Actividad, ActividadRequest, FotoActividad, TipoActividadResponse } from '../../../../shared/interfaces/actividades-interface';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { PlantaResponse } from '../../../../shared/interfaces/plantas-interface';
import { ActividadesService } from '../../../../shared/services/actividades.service';
import { AlertService } from '../../../../shared/services/alert.service';
import { FOTOS_MAXIMAS_ACTIVIDAD, reducirFoto } from '../../../../shared/utils/fotos';

export interface ActivityModalData {
  planta: PlantaResponse;
  tipos: TipoActividadResponse[];
  /** Fecha de hoy (AAAA-MM-DD) y días hacia atrás que se permiten. */
  hoy: string;
  diasAtras: number;
  actividad?: Actividad;
}

interface FotoNueva {
  archivo: File;
  vista: string;
}

/** Registrar o corregir una actividad de la bitácora, con sus fotos. */
@Component({
  selector: 'app-activity-modal-component',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatTooltipModule],
  templateUrl: './activity-modal-component.html',
  styleUrl: './activity-modal-component.scss',
})

export class ActivityModalComponent {
  readonly data: ActivityModalData = inject(MAT_DIALOG_DATA);
  private readonly actividadesService = inject(ActividadesService);
  private readonly alertService = inject(AlertService);
  private readonly dialogRef = inject(MatDialogRef<ActivityModalComponent>);

  readonly maximo = FOTOS_MAXIMAS_ACTIVIDAD;
  readonly actividad = this.data.actividad;
  readonly isEditMode = !!this.actividad;
  /** Con el servicio de fotos activo, toda actividad lleva al menos una. */
  readonly fotosActivas = this.actividad?.fotos_requeridas ?? this.data.planta.fotos_actividades;
  readonly fechaMinima = sumarDias(this.data.hoy, -this.data.diasAtras);
  readonly tipos = this.data.tipos.filter(t => t.estado || t.id_tipo_actividad === this.actividad?.id_tipo_actividad);

  readonly tipo = signal<number | null>(this.actividad?.id_tipo_actividad ?? null);
  readonly fecha = signal<string>(this.actividad?.fecha_actividad ?? this.data.hoy);
  readonly descripcion = signal<string>(this.actividad?.descripcion ?? '');
  readonly existentes: FotoActividad[] = this.actividad?.fotos ?? [];
  readonly aQuitar = signal<ReadonlySet<number>>(new Set());
  readonly nuevas = signal<FotoNueva[]>([]);

  readonly preparando = signal<boolean>(false);
  readonly isSaving = signal<boolean>(false);
  readonly intentado = signal<boolean>(false);
  readonly erroresServidor = signal<Record<string, string[]>>({});

  readonly totalFotos = computed(() =>
    this.existentes.length - this.aQuitar().size + this.nuevas().length);
  readonly puedeAgregar = computed(() => this.fotosActivas && this.totalFotos() < this.maximo);
  readonly muestraFotos = this.fotosActivas || this.existentes.length > 0;

  readonly errores = computed(() => {
    const errores: Record<string, string> = {};
    if (!this.tipo()) errores['id_tipo_actividad'] = 'Elija el tipo de actividad.';
    const fecha = this.fecha();
    const fechaCambio = fecha !== this.actividad?.fecha_actividad;
    if (!fecha) errores['fecha_actividad'] = 'Indique la fecha.';
    else if (fechaCambio && fecha > this.data.hoy) errores['fecha_actividad'] = 'No puede ser una fecha futura.';
    else if (fechaCambio && fecha < this.fechaMinima) errores['fecha_actividad'] = `Solo hasta ${this.data.diasAtras} días atrás.`;
    if (!this.descripcion().trim()) errores['descripcion'] = 'Describa la actividad realizada.';
    if (this.fotosActivas && this.totalFotos() === 0) errores['fotos'] = 'Adjunte al menos una foto de la actividad.';
    return errores;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.nuevas().forEach(f => URL.revokeObjectURL(f.vista)));
  }

  /** Error a mostrar: primero el del servidor; el propio, tras intentar guardar. */
  errorDe(campo: string): string {
    return this.erroresServidor()[campo]?.[0] ?? (this.intentado() ? this.errores()[campo] ?? '' : '');
  }

  cambiar(campo: 'fecha' | 'descripcion', valor: string): void {
    this[campo].set(valor);
    this.limpiarError(campo === 'fecha' ? 'fecha_actividad' : 'descripcion');
  }

  elegirTipo(id: number): void {
    this.tipo.set(id);
    this.limpiarError('id_tipo_actividad');
  }

  // ---------- Fotos
  async agregarFotos(input: HTMLInputElement): Promise<void> {
    const archivos = Array.from(input.files ?? []);
    input.value = '';
    if (!archivos.length) return;
    const lugar = this.maximo - this.totalFotos();
    if (archivos.length > lugar) {
      this.alertService.warning(`Se permiten hasta ${this.maximo} fotos por actividad.`, 4000);
    }
    this.preparando.set(true);
    try {
      const reducidas = await Promise.all(archivos.slice(0, Math.max(lugar, 0)).map(a => reducirFoto(a)));
      this.nuevas.update(actuales => [
        ...actuales,
        ...reducidas.map(archivo => ({ archivo, vista: URL.createObjectURL(archivo) })),
      ]);
      this.limpiarError('fotos');
    } finally {
      this.preparando.set(false);
    }
  }

  quitarNueva(indice: number): void {
    const foto = this.nuevas()[indice];
    if (foto) URL.revokeObjectURL(foto.vista);
    this.nuevas.update(actuales => actuales.filter((_, i) => i !== indice));
  }

  alternarExistente(foto: FotoActividad): void {
    this.aQuitar.update(ids => {
      const copia = new Set(ids);
      if (!copia.delete(foto.id_foto_actividad)) copia.add(foto.id_foto_actividad);
      return copia;
    });
  }

  // ---------- Guardado
  onSave(event: Event): void {
    event.preventDefault();
    this.intentado.set(true);
    if (this.isSaving() || this.preparando() || Object.keys(this.errores()).length) return;

    this.isSaving.set(true);
    this.erroresServidor.set({});
    const datos: ActividadRequest = {
      id_planta: this.data.planta.id_planta,
      id_tipo_actividad: this.tipo()!,
      descripcion: this.descripcion().trim(),
      fecha_actividad: this.fecha(),
    };
    if (this.actividad) {
      this.actualizar(this.actividad, datos);
    } else {
      this.actividadesService.crear(datos, this.nuevas().map(f => f.archivo)).subscribe({
        next: () => this.terminar('Actividad registrada.'),
        error: (err: AppHttpError) => this.fallo(err, false),
      });
    }
  }

  /** Primero los datos, luego las fotos nuevas y al final las que se quitan. */
  private actualizar(actividad: Actividad, datos: ActividadRequest): void {
    const cambios: Partial<ActividadRequest> = {};
    if (datos.id_tipo_actividad !== actividad.id_tipo_actividad) cambios.id_tipo_actividad = datos.id_tipo_actividad;
    if (datos.descripcion !== actividad.descripcion) cambios.descripcion = datos.descripcion;
    if (datos.fecha_actividad !== actividad.fecha_actividad) cambios.fecha_actividad = datos.fecha_actividad;

    let avanzo = false;
    const pasos: Observable<unknown>[] = [];
    if (Object.keys(cambios).length) pasos.push(this.actividadesService.actualizar(actividad.id_actividad, cambios));
    if (this.nuevas().length) pasos.push(this.actividadesService.agregarFotos(actividad.id_actividad, this.nuevas().map(f => f.archivo)));
    for (const id of this.aQuitar()) pasos.push(this.actividadesService.quitarFoto(actividad.id_actividad, id));
    if (!pasos.length) {
      this.dialogRef.close(false);
      return;
    }
    // Se anota cada paso cumplido para saber si quedó algo guardado ante un error
    concat(...pasos.map(paso => paso.pipe(tap(() => avanzo = true)))).pipe(toArray()).subscribe({
      next: () => this.terminar('Actividad actualizada.'),
      error: (err: AppHttpError) => this.fallo(err, avanzo),
    });
  }

  private terminar(mensaje: string): void {
    this.isSaving.set(false);
    this.alertService.success(mensaje, 2000);
    this.dialogRef.close(true);
  }

  private fallo(err: AppHttpError, guardoAlgo: boolean): void {
    this.isSaving.set(false);
    if (err.status === 0) {
      this.alertService.error('Sin conexión. Vuelva a intentar cuando tenga señal.', 6000);
      return;
    }
    this.alertService.error(err.mensajeCompleto || 'No se pudo guardar la actividad.', 7000);
    this.erroresServidor.set(err.detalles ?? {});
    // Si una parte ya se guardó, se cierra para que la lista muestre lo real
    if (guardoAlgo) this.dialogRef.close(true);
  }

  private limpiarError(campo: string): void {
    if (this.erroresServidor()[campo]) {
      this.erroresServidor.update(({ [campo]: _, ...resto }) => resto);
    }
  }
}

function sumarDias(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia + dias)).toISOString().slice(0, 10);
}
