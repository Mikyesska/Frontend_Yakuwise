import { PlantaAsignada, ProyectoAsignado } from './usuario-interface';

/** Datos de quien inició sesión (GET /security/perfil/). */
export interface Perfil {
  id_usuario: number;
  nombre_usuario: string;
  email_institucional: string;
  /** Null si el usuario no tiene persona (p. ej. el superusuario). */
  nombres: string | null;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  nombre_completo: string;
  genero: string | null;
  tipo_documento: string | null;
  numero_documento: string | null;
  telefono: string | null;
  correo_personal: string | null;
  /** Enlace firmado que vence a las pocas horas; null si no tiene foto. */
  foto: string | null;
  es_superusuario: boolean;
  roles: Array<{ id_rol: number; nombre_rol: string }>;
  proyectos: ProyectoAsignado[];
  plantas: PlantaAsignada[];
  last_login: string | null;
  fecha_creacion: string;
}

/** Lo único que cada quien cambia de su perfil. */
export interface PerfilContacto {
  telefono: string;
  correo_personal: string;
}

export interface PerfilResponse {
  message?: string;
  data: Perfil;
}
