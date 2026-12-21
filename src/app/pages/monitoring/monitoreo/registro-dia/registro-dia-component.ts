import { Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, untracked } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../../core/services/auth.service';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { VisorFotosComponent, VisorFotosData, VisorFotosResultado } from '../../../../shared/components/visor-fotos/visor-fotos.component';
import { AppHttpError } from '../../../../shared/interfaces/error-interface';
import { Jornada, JornadaHorario, JornadaParametro, JornadaPunto, JornadaRegistro } from '../../../../shared/interfaces/monitoreos-interface';
import { AlertService } from '../../../../shared/services/alert.service';
import { MonitoreosService } from '../../../../shared/services/monitoreos.service';
import { reducirFoto } from '../../../../shared/utils/fotos';
import { EvaluacionMedicion, evaluarMedicion, formatRango } from '../../../../shared/utils/medicion';
import { CorrectMeasurementModalComponent } from '../../modals/correct-measurement/correct-measurement-modal-component';

interface Borrador {
  valor: string;
  observacion: string;
}

type Borradores = Record<number, Borrador>;

interface ResumenHorario {
  horario: JornadaHorario;
  total: number;
  registrados: number;
  conBorrador: boolean;
  estado: 'completo' | 'atrasado' | 'pendiente' | 'sin-programar';
  /** Quedó incompleto y ya pasó su turno: empezó (o se llenó) un horario posterior, o el día terminó. */
  fueraDeHora: boolean;
}

const PREFIJO_BORRADOR = 'monitoreo_borrador';

/** Hoja de registro del operador: horario → puntos → parámetros. */
@Component({
  selector: 'app-registro-dia-component',
  imports: [DatePipe, NgTemplateOutlet, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './registro-dia-component.html',
  styleUrl: './registro-dia-component.scss',
})

export class RegistroDiaComponent {
  private readonly monitoreosService = inject(MonitoreosService);
  private readonly alertService = inject(AlertService);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private loadSubscription?: Subscription;

  readonly idPlanta = input.required<number>();

  readonly jornada = signal<Jornada | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly isSaving = signal<boolean>(false);
  readonly selectedHorarioId = signal<number | null>(null);
  readonly borradores = signal<Borradores>({});
  readonly notasAbiertas = signal<ReadonlySet<number>>(new Set());
  readonly erroresServidor = signal<Record<number, string>>({});
  /** Mediciones cuya foto se está subiendo o quitando. */
  readonly fotoEnCurso = signal<ReadonlySet<number>>(new Set());
  /** null = hoy, según el servidor. */
  private readonly fecha = signal<string | null>(null);

  readonly formatRango = formatRango;

  readonly esHoy = computed(() => this.jornada()?.fecha === this.jornada()?.hoy);

  readonly resumenes = computed<ResumenHorario[]>(() => {
    const jornada = this.jornada();
    if (!jornada) return [];
    const borradores = this.borradores();
    const ahora = this.horaActual();
    const diaPasado = jornada.fecha < jornada.hoy;
    const conteos = jornada.horarios.map(horario => {
      const parametros = this.parametrosDe(horario);
      const programados = parametros.filter(p => p.programado);
      return { horario, parametros, programados, registrados: programados.filter(p => p.registro).length };
    });
    return conteos.map(({ horario, parametros, programados, registrados }) => {
      const pasado = diaPasado || horario.hora < ahora;
      let estado: ResumenHorario['estado'] = pasado ? 'atrasado' : 'pendiente';
      if (programados.length === 0) estado = 'sin-programar';
      else if (registrados === programados.length) estado = 'completo';
      const posteriores = conteos.filter(c => c.horario.hora > horario.hora && c.programados.length > 0);
      const turnoPasado =
        diaPasado || posteriores.some(c => (this.esHoy() && c.horario.hora <= ahora) || c.registrados > 0);
      return {
        horario,
        total: programados.length,
        registrados,
        conBorrador: parametros.some(p => !!borradores[p.id_parametro_punto_muestreo]?.valor.trim()),
        estado,
        fueraDeHora: (estado === 'atrasado' || estado === 'pendiente') && turnoPasado,
      };
    });
  });

  readonly avance = computed(() => {
    const total = this.resumenes().reduce((suma, r) => suma + r.total, 0);
    const registrados = this.resumenes().reduce((suma, r) => suma + r.registrados, 0);
    return { total, registrados, porcentaje: total ? Math.round((registrados / total) * 100) : 0 };
  });

  readonly selectedHorario = computed(() =>
    this.jornada()?.horarios.find(h => h.id_horario === this.selectedHorarioId()) ?? null);

  readonly horarioSinIniciar = computed(() => this.esHoy() && (this.selectedHorario()?.hora ?? '') > this.horaActual());

  readonly puntosProgramados = computed(() => this.filtrarPuntos(p => p.programado));
  /** Parámetros que hoy no tocan: se pueden medir igual, pero no estorban. */
  readonly puntosExtra = computed(() => this.filtrarPuntos(p => !p.programado));
  readonly totalExtra = computed(() => this.puntosExtra().reduce((suma, p) => suma + p.parametros.length, 0));
  readonly extraConDatos = computed(() => this.puntosExtra().some(punto => punto.parametros.some(
    p => p.registro || this.borradores()[p.id_parametro_punto_muestreo])));

  /** Valores escritos en el horario seleccionado y aún sin guardar. */
  readonly porGuardar = computed(() => {
    const horario = this.selectedHorario();
    if (!horario) return [];
    return horario.puntos.flatMap(punto => punto.parametros
      .filter(p => !p.registro && !!this.borradores()[p.id_parametro_punto_muestreo]?.valor.trim())
      .map(parametro => ({ punto, parametro, evaluacion: this.evaluar(parametro) })));
  });

  constructor() {
    // Al cambiar de planta se vuelve a hoy
    effect(() => {
      this.idPlanta();
      untracked(() => {
        this.fecha.set(null);
        this.selectedHorarioId.set(null);
        this.load(true);
      });
    });

    // Al volver a la app en el celular se actualiza lo que registraron otros
    const alVolver = () => {
      if (document.visibilityState === 'visible' && !this.isSaving()) this.load();
    };
    document.addEventListener('visibilitychange', alVolver);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', alVolver);
      this.loadSubscription?.unsubscribe();
    });
  }

  // ---------- Carga
  load(mostrarCarga = false): void {
    if (mostrarCarga) {
      this.isLoading.set(true);
      this.jornada.set(null);
      this.erroresServidor.set({});
    }
    this.loadError.set('');
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.monitoreosService.getJornada(this.idPlanta(), this.fecha()).subscribe({
      next: (jornada) => {
        const cambioDeDia = this.jornada()?.fecha !== jornada.fecha;
        this.jornada.set(jornada);
        this.isLoading.set(false);
        this.restaurarBorradores(jornada, cambioDeDia);
        if (cambioDeDia || !this.selectedHorario()) {
          this.selectedHorarioId.set(this.horarioSugerido());
        }
      },
      error: (err: AppHttpError) => {
        this.isLoading.set(false);
        const mensaje = err.status === 403
          ? 'Tu rol no tiene acceso al registro de monitoreo.'
          : err.mensajeGeneral || 'Error al cargar la hoja de registro.';
        // Si ya hay una hoja en pantalla se conserva: el operador puede seguir escribiendo
        if (!this.jornada()) this.loadError.set(mensaje);
      }
    });
  }

  cambiarFecha(fecha: string | null): void {
    const hoy = this.jornada()?.hoy;
    if (fecha && hoy && fecha > hoy) return;
    this.fecha.set(fecha === hoy ? null : fecha);
    this.load(true);
  }

  moverDia(dias: number): void {
    const actual = this.jornada()?.fecha;
    if (!actual) return;
    const [anio, mes, dia] = actual.split('-').map(Number);
    this.cambiarFecha(new Date(Date.UTC(anio, mes - 1, dia + dias)).toISOString().slice(0, 10));
  }

  selectHorario(horario: JornadaHorario): void {
    this.selectedHorarioId.set(horario.id_horario);
  }

  /** El último horario ya iniciado con pendientes; si no hay, el siguiente pendiente. */
  private horarioSugerido(): number | null {
    const resumenes = this.resumenes();
    const incompletos = resumenes.filter(r => r.estado === 'atrasado' || r.estado === 'pendiente');
    const iniciados = incompletos.filter(r => r.estado === 'atrasado');
    const sugerido = iniciados.at(-1) ?? incompletos[0] ?? resumenes.find(r => r.total > 0) ?? resumenes[0];
    return sugerido?.horario.id_horario ?? null;
  }

  private horaActual(): string {
    const ahora = new Date();
    return `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  }

  private parametrosDe(horario: JornadaHorario): JornadaParametro[] {
    return horario.puntos.flatMap(p => p.parametros);
  }

  private filtrarPuntos(filtro: (p: JornadaParametro) => boolean): JornadaPunto[] {
    return (this.selectedHorario()?.puntos ?? [])
      .map(punto => ({ ...punto, parametros: punto.parametros.filter(filtro) }))
      .filter(punto => punto.parametros.length > 0);
  }

  // ---------- Escritura
  evaluar(parametro: JornadaParametro): EvaluacionMedicion {
    return evaluarMedicion(this.borradores()[parametro.id_parametro_punto_muestreo]?.valor ?? '', parametro);
  }

  escribir(parametro: JornadaParametro, cambio: Partial<Borrador>): void {
    const id = parametro.id_parametro_punto_muestreo;
    this.borradores.update(actuales => {
      const borrador: Borrador = { ...(actuales[id] ?? { valor: '', observacion: '' }), ...cambio };
      const { [id]: _, ...resto } = actuales;
      return borrador.valor.trim() || borrador.observacion.trim() ? { ...resto, [id]: borrador } : resto;
    });
    if (cambio.valor !== undefined && this.erroresServidor()[id]) {
      this.erroresServidor.update(({ [id]: _, ...resto }) => resto);
    }
    this.guardarBorradores();
  }

  abrirNota(parametro: JornadaParametro): void {
    this.notasAbiertas.update(ids => new Set(ids).add(parametro.id_parametro_punto_muestreo));
  }

  mostrarNota(parametro: JornadaParametro): boolean {
    const id = parametro.id_parametro_punto_muestreo;
    return this.notasAbiertas().has(id)
      || !!this.borradores()[id]?.observacion
      || this.evaluar(parametro).estado === 'fuera';
  }

  /** Enter pasa al siguiente casillero, como al llenar una hoja de papel. */
  siguienteCampo(event: Event): void {
    event.preventDefault();
    const campos = Array.from(this.host.nativeElement.querySelectorAll<HTMLInputElement>('input.value-input'));
    const siguiente = campos[campos.indexOf(event.target as HTMLInputElement) + 1];
    if (siguiente) siguiente.focus();
    else (event.target as HTMLInputElement).blur();
  }

  // ---------- Borradores: si se cae la señal o se cierra la app, no se pierde lo escrito
  private claveBorrador(jornada: Jornada): string {
    const usuario = this.authService.getUserData()?.id_usuario ?? 0;
    return `${PREFIJO_BORRADOR}_${usuario}_${jornada.id_planta}_${jornada.fecha}`;
  }

  private guardarBorradores(): void {
    const jornada = this.jornada();
    if (!jornada) return;
    try {
      const clave = this.claveBorrador(jornada);
      if (Object.keys(this.borradores()).length) {
        localStorage.setItem(clave, JSON.stringify(this.borradores()));
      } else {
        localStorage.removeItem(clave);
      }
    } catch {
      // Sin almacenamiento disponible se sigue trabajando en memoria
    }
  }

  private restaurarBorradores(jornada: Jornada, desdeEquipo: boolean): void {
    let borradores = this.borradores();
    if (desdeEquipo) {
      try {
        borradores = JSON.parse(localStorage.getItem(this.claveBorrador(jornada)) ?? '{}');
      } catch {
        borradores = {};
      }
    }
    // Solo tienen sentido para parámetros que siguen sin registrarse
    const pendientes = new Set(jornada.horarios.flatMap(h => this.parametrosDe(h))
      .filter(p => !p.registro)
      .map(p => p.id_parametro_punto_muestreo));
    this.borradores.set(jornada.se_puede_registrar
      ? Object.fromEntries(Object.entries(borradores).filter(([id]) => pendientes.has(Number(id))))
      : {});
    this.guardarBorradores();
  }

  // ---------- Guardado
  guardar(): void {
    const filas = this.porGuardar();
    if (!filas.length || this.isSaving()) return;

    const invalida = filas.find(f => f.evaluacion.valor === null);
    if (invalida) {
      this.alertService.error('Hay valores por corregir antes de guardar.');
      this.enfocar(invalida.parametro.id_parametro_punto_muestreo);
      return;
    }

    const fuera = filas.filter(f => f.evaluacion.estado === 'fuera');
    if (!fuera.length) {
      this.enviar();
      return;
    }
    const detalle = fuera.map(({ punto, parametro, evaluacion }) => {
      const rango = formatRango(parametro.limite!.limite_inferior, parametro.limite!.limite_superior);
      return `• ${parametro.nombre_parametro} en ${punto.nombre_punto_muestreo}: ${evaluacion.valor} ${parametro.unidad} (límite ${rango})`;
    }).join('\n');
    this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
      data: {
        title: fuera.length === 1 ? 'Valor fuera del límite' : `${fuera.length} valores fuera del límite`,
        message: `${detalle}\n\nSi la lectura es correcta, confírmela: se registrará como anormalidad y se avisará a supervisión.`,
        confirmLabel: 'Confirmar lectura',
      },
      panelClass: 'custom-responsive-modal-confirm',
    }).afterClosed().subscribe(confirmado => {
      if (confirmado) this.enviar();
    });
  }

  private enviar(): void {
    const jornada = this.jornada();
    const filas = this.porGuardar();
    if (!jornada || !filas.length) return;

    this.isSaving.set(true);
    this.erroresServidor.set({});
    this.monitoreosService.registrar({
      fecha: jornada.fecha,
      registros: filas.map(({ parametro, evaluacion }) => ({
        id_parametro_punto_muestreo: parametro.id_parametro_punto_muestreo,
        valor: evaluacion.valor!,
        observacion: this.borradores()[parametro.id_parametro_punto_muestreo]?.observacion.trim() ?? '',
      })),
    }).subscribe({
      next: ({ fuera_de_rango, avisados }) => {
        this.isSaving.set(false);
        const guardadas = filas.length === 1 ? '1 medición registrada' : `${filas.length} mediciones registradas`;
        if (fuera_de_rango) {
          const aviso = avisados ? 'Ya se avisó a supervisión.' : 'Avise a su supervisor.';
          this.alertService.warning(`${guardadas}, ${fuera_de_rango} fuera del límite. ${aviso}`, 6000);
        } else {
          this.alertService.success(`${guardadas}.`, 2500);
        }
        // Al recargar se descartan los borradores que ya quedaron registrados
        this.load();
      },
      error: (err: AppHttpError) => {
        this.isSaving.set(false);
        if (err.status === 0) {
          this.alertService.error('Sin conexión. Lo escrito quedó guardado en este equipo: vuelva a intentar cuando tenga señal.', 7000);
          return;
        }
        this.alertService.error(err.mensajeCompleto || 'No se pudieron guardar las mediciones.', 7000);
        this.erroresServidor.set(Object.fromEntries(
          Object.entries(err.detalles ?? {}).map(([id, mensajes]) => [id, mensajes[0]])));
        this.load();
      }
    });
  }

  private enfocar(id: number): void {
    const campo = this.host.nativeElement.querySelector<HTMLInputElement>(`#valor-${id}`);
    campo?.focus();
    campo?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  // ---------- Corrección
  corregir(punto: JornadaPunto, parametro: JornadaParametro): void {
    this.dialog.open(CorrectMeasurementModalComponent, {
      data: { punto: punto.nombre_punto_muestreo, parametro },
      disableClose: true,
      panelClass: 'custom-responsive-modal-correct-measurement',
    }).afterClosed().subscribe(corregido => {
      if (corregido) this.load();
    });
  }

  // ---------- Foto de la lectura (si el proyecto lo tiene activado)
  async subirFoto(registro: JornadaRegistro, input: HTMLInputElement): Promise<void> {
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    this.marcarFoto(registro.id_monitoreo, true);
    const foto = await reducirFoto(archivo);
    this.monitoreosService.subirFoto(registro.id_monitoreo, foto).subscribe({
      next: () => {
        this.marcarFoto(registro.id_monitoreo, false);
        this.alertService.success('Foto adjuntada.', 2000);
        this.load();
      },
      error: (err: AppHttpError) => {
        this.marcarFoto(registro.id_monitoreo, false);
        this.alertService.error(err.status === 0
          ? 'Sin conexión. Vuelva a intentar cuando tenga señal.'
          : err.mensajeGeneral || 'No se pudo subir la foto.', 6000);
      }
    });
  }

  verFoto(parametro: JornadaParametro, registro: JornadaRegistro): void {
    if (!registro.foto) return;
    this.dialog.open<VisorFotosComponent, VisorFotosData, VisorFotosResultado>(VisorFotosComponent, {
      data: {
        titulo: `${parametro.nombre_parametro}: ${registro.valor} ${parametro.unidad}`,
        fotos: [registro.foto],
        puedeQuitar: registro.puede_corregir,
      },
      panelClass: 'custom-responsive-modal-photos',
    }).afterClosed().subscribe(resultado => {
      if (resultado) this.quitarFoto(registro);
    });
  }

  private quitarFoto(registro: JornadaRegistro): void {
    this.marcarFoto(registro.id_monitoreo, true);
    this.monitoreosService.quitarFoto(registro.id_monitoreo).subscribe({
      next: () => {
        this.marcarFoto(registro.id_monitoreo, false);
        this.alertService.success('Foto quitada.', 2000);
        this.load();
      },
      error: (err: AppHttpError) => {
        this.marcarFoto(registro.id_monitoreo, false);
        this.alertService.error(err.mensajeGeneral || 'No se pudo quitar la foto.');
      }
    });
  }

  private marcarFoto(id: number, enCurso: boolean): void {
    this.fotoEnCurso.update(ids => {
      const copia = new Set(ids);
      if (enCurso) copia.add(id); else copia.delete(id);
      return copia;
    });
  }
}
