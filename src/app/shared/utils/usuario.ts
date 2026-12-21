import { LoginResponse } from '../interfaces/login-interface';

type DatosUsuario = LoginResponse['data'];

/** Roles con forma femenina conocida; los demás (Gerencia, Cliente) no cambian. */
const ROLES_FEMENINOS: Record<string, string> = {
  ADMINISTRADOR: 'Administradora',
  SUPERVISOR: 'Supervisora',
  OPERADOR: 'Operadora',
  'JEFE DE OPERACIONES': 'Jefa de operaciones',
};

function capitalizar(texto: string): string {
  const minusculas = texto.trim().toLowerCase();
  return minusculas.charAt(0).toUpperCase() + minusculas.slice(1);
}

/** "Supervisora" o "Supervisor" según el género registrado de la persona. */
export function nombreRol(nombre: string, genero?: string | null): string {
  const clave = nombre.trim().toUpperCase();
  if (genero === 'F' && ROLES_FEMENINOS[clave]) return ROLES_FEMENINOS[clave];
  return capitalizar(nombre);
}

/** Rol con el que se está trabajando; el superadmin sin roles se muestra como tal. */
export function rolActual(datos: DatosUsuario | null, idRol: number | null): string {
  if (!datos) return '';
  const rol = datos.roles?.find(r => r.id_rol === idRol) ?? datos.roles?.[0];
  if (rol) return nombreRol(rol.nombre_rol, datos.genero);
  return datos.es_superusuario ? (datos.genero === 'F' ? 'Superadministradora' : 'Superadministrador') : '';
}

/** Primer nombre, para saludos cercanos. */
export function primerNombre(nombres: string | null | undefined): string {
  return capitalizar(nombres?.trim().split(/\s+/)[0] ?? '');
}
