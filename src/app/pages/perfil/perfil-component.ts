import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { email, form, FormField, maxLength, minLength, pattern, required, validate } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/services/auth.service';
import { AlertService } from '../../shared/services/alert.service';
import { FormErrorService } from '../../shared/services/form-error.service';
import { IconService } from '../../shared/services/icon.service';
import { PerfilService } from '../../shared/services/perfil.service';
import { AppHttpError } from '../../shared/interfaces/error-interface';
import { UpdatePasswordRequest } from '../../shared/interfaces/login-interface';
import { Perfil, PerfilContacto } from '../../shared/interfaces/perfil-interface';
import { NumerosDirective } from '../../shared/directives/numeros-directive';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { reducirFoto } from '../../shared/utils/fotos';

// El servidor la recorta a 400 px: basta con subirla algo más grande

const LADO_FOTO_PERFIL = 800;
const GENEROS: Record<string, string> = { M: 'Masculino', F: 'Femenino' };
// La misma regla que al actualizar la contraseña por primera vez
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

@Component({
  selector: 'app-perfil-component',
  imports: [
    DatePipe, TitleCasePipe, RouterLink, FormField, MatButtonModule, MatChipsModule,
    MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, NumerosDirective,
  ],
  templateUrl: './perfil-component.html',
  styleUrl: './perfil-component.scss',
})

export class PerfilComponent implements OnInit {
  private readonly perfilService = inject(PerfilService);
  private readonly authService = inject(AuthService);
  private readonly alertService = inject(AlertService);
  private readonly iconService = inject(IconService);
  private readonly dialog = inject(MatDialog);
  protected readonly errorService = inject(FormErrorService);

  readonly errorIconPath = this.iconService.getIconPath('error');

  perfil = signal<Perfil | null>(null);
  cargando = signal(true);
  error = signal<string | null>(null);

  readonly iniciales = computed(() => {
    const p = this.perfil();
    if (!p) return '';
    const partes = [p.nombres, p.apellido_paterno].filter((x): x is string => !!x);
    const texto = partes.length ? partes : [p.nombre_usuario];
    return texto.map((x) => x.trim()[0] ?? '').join('').toUpperCase();
  });
  readonly genero = computed(() => GENEROS[this.perfil()?.genero ?? ''] ?? '—');
  readonly tienePersona = computed(() => this.perfil()?.numero_documento != null);

  // --- Foto -----------------------------------------------------------------
  subiendoFoto = signal(false);
  /** El enlace firmado venció o no cargó: se muestran las iniciales. */
  fotoFallida = signal(false);
  readonly fotoVisible = computed(() => (this.fotoFallida() ? null : this.perfil()?.foto ?? null));

  // --- Contacto -------------------------------------------------------------
  guardandoContacto = signal(false);
  contactoErrors = signal<Record<string, string[]>>({});
  contactoModel = signal<PerfilContacto>({ telefono: '', correo_personal: '' });
  contactoForm = form(this.contactoModel, (f) => {
    pattern(f.telefono, /^(\d{7,9})?$/, { message: 'El teléfono debe tener entre 7 y 9 dígitos.' });
    email(f.correo_personal, { message: 'Ingrese un correo válido.' });
    maxLength(f.correo_personal, 200, { message: 'El correo debe tener máximo 200 caracteres.' });
  });
  telefonoError = this.errorService.createFieldTracker(this.contactoForm.telefono, this.contactoErrors, 'telefono');
  correoError = this.errorService.createFieldTracker(this.contactoForm.correo_personal, this.contactoErrors, 'correo_personal');

  readonly contactoCambiado = computed(() => {
    const p = this.perfil();
    const m = this.contactoModel();
    return !!p && (m.telefono !== (p.telefono ?? '') || m.correo_personal !== (p.correo_personal ?? ''));
  });

  // --- Contraseña -----------------------------------------------------------
  guardandoPassword = signal(false);
  hideActual = signal(true);
  hideNueva = signal(true);
  hideConfirmacion = signal(true);
  passwordErrors = signal<Record<string, string[]>>({});
  passwordModel = signal<UpdatePasswordRequest>({ password_actual: '', password_nueva: '', password_confirmacion: '' });
  passwordForm = form(this.passwordModel, (f) => {
    required(f.password_actual, { message: 'La contraseña actual es requerida.' });
    required(f.password_nueva, { message: 'La nueva contraseña es requerida.' });
    required(f.password_confirmacion, { message: 'Confirme la nueva contraseña.' });
    minLength(f.password_nueva, 8, { message: 'La contraseña debe tener mínimo 8 caracteres.' });
    maxLength(f.password_nueva, 50, { message: 'La contraseña debe tener máximo 50 caracteres.' });
    pattern(f.password_nueva, PASSWORD_REGEX, {
      message: 'Debe tener al menos una mayúscula, una minúscula, un número y un carácter especial (@$!%*?&).',
    });
    validate(f.password_confirmacion, ({ value, valueOf }) =>
      value() && value() !== valueOf(f.password_nueva)
        ? { kind: 'distinta', message: 'Las contraseñas no coinciden.' }
        : null,
    );
  });
  actualError = this.errorService.createFieldTracker(this.passwordForm.password_actual, this.passwordErrors, 'password_actual');
  nuevaError = this.errorService.createFieldTracker(this.passwordForm.password_nueva, this.passwordErrors, 'password_nueva');
  confirmacionError = this.errorService.createFieldTracker(this.passwordForm.password_confirmacion, this.passwordErrors, 'password_confirmacion');

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.perfilService.getPerfil().subscribe({
      next: ({ data }) => {
        this.setPerfil(data);
        this.cargando.set(false);
      },
      error: (err: AppHttpError) => {
        this.error.set(err.mensajeGeneral || 'No se pudo cargar su perfil.');
        this.cargando.set(false);
      },
    });
  }

  private setPerfil(perfil: Perfil): void {
    this.perfil.set(perfil);
    this.fotoFallida.set(false);
    this.contactoModel.set({ telefono: perfil.telefono ?? '', correo_personal: perfil.correo_personal ?? '' });
  }

  async elegirFoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      this.alertService.error('Elija una imagen JPG, PNG o WEBP.');
      return;
    }
    this.subiendoFoto.set(true);
    const foto = await reducirFoto(archivo, LADO_FOTO_PERFIL);
    this.perfilService.subirFoto(foto).subscribe({
      next: ({ data }) => {
        this.actualizarFoto(data.foto);
        this.alertService.success('Foto de perfil actualizada.');
      },
      error: (err: AppHttpError) => {
        this.subiendoFoto.set(false);
        this.alertService.error(err.detalles?.['foto']?.[0] ?? err.mensajeGeneral);
      },
    });
  }

  quitarFoto(): void {
    this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
      data: { title: 'Quitar foto', message: '¿Quitar su foto de perfil?', confirmLabel: 'Quitar' },
      panelClass: 'custom-responsive-modal-confirm',
    }).afterClosed().subscribe((confirmado) => {
      if (!confirmado) return;
      this.subiendoFoto.set(true);
      this.perfilService.quitarFoto().subscribe({
        next: ({ data }) => {
          this.actualizarFoto(data.foto);
          this.alertService.success('Foto de perfil eliminada.');
        },
        error: (err: AppHttpError) => {
          this.subiendoFoto.set(false);
          this.alertService.error(err.mensajeGeneral);
        },
      });
    });
  }

  /** Sin tocar el resto del formulario; también la cambia en el encabezado. */
  private actualizarFoto(foto: string | null): void {
    this.subiendoFoto.set(false);
    this.fotoFallida.set(false);
    this.perfil.update((p) => (p ? { ...p, foto } : p));
    const userData = this.authService.getUserData();
    if (userData) this.authService.saveUserData({ ...userData, foto });
  }

  descartarContacto(): void {
    const p = this.perfil();
    if (p) this.setPerfil(p);
    this.contactoErrors.set({});
  }

  guardarContacto(event: Event): void {
    event.preventDefault();
    if (this.contactoForm().invalid()) {
      this.contactoForm.telefono().markAsTouched();
      this.contactoForm.correo_personal().markAsTouched();
      return;
    }
    const { telefono, correo_personal } = this.contactoModel();
    this.guardandoContacto.set(true);
    this.perfilService.updateContacto({ telefono: telefono.trim(), correo_personal: correo_personal.trim() }).subscribe({
      next: ({ data }) => {
        this.guardandoContacto.set(false);
        this.setPerfil(data);
        this.alertService.success('Datos de contacto actualizados.');
      },
      error: (err: AppHttpError) => {
        this.guardandoContacto.set(false);
        this.alertService.error(err.mensajeGeneral);
        if (err.detalles) this.contactoErrors.set(err.detalles);
      },
    });
  }

  cambiarPassword(event: Event): void {
    event.preventDefault();
    if (this.passwordForm().invalid()) {
      this.passwordForm.password_actual().markAsTouched();
      this.passwordForm.password_nueva().markAsTouched();
      this.passwordForm.password_confirmacion().markAsTouched();
      return;
    }
    this.guardandoPassword.set(true);
    this.authService.updatePassword(this.passwordModel()).subscribe({
      next: () => {
        this.guardandoPassword.set(false);
        this.passwordForm().reset({ password_actual: '', password_nueva: '', password_confirmacion: '' });
        this.passwordErrors.set({});
        this.alertService.success('Contraseña actualizada correctamente.');
      },
      error: (err: AppHttpError) => {
        this.guardandoPassword.set(false);
        this.alertService.error(err.mensajeGeneral);
        if (err.detalles) this.passwordErrors.set(err.detalles);
      },
    });
  }
}
