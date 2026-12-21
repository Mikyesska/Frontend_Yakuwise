import { nombreRol, primerNombre, rolActual } from './usuario';

describe('usuario', () => {
  it('escribe el rol según el género', () => {
    expect(nombreRol('SUPERVISOR', 'F')).toBe('Supervisora');
    expect(nombreRol('SUPERVISOR', 'M')).toBe('Supervisor');
    expect(nombreRol('GERENCIA', 'F')).toBe('Gerencia');
    expect(nombreRol('JEFE DE OPERACIONES', null)).toBe('Jefe de operaciones');
  });

  it('toma el rol elegido, o el primero si no hay elección', () => {
    const datos = {
      genero: 'F',
      roles: [{ id_rol: 2, nombre_rol: 'OPERADOR' }, { id_rol: 3, nombre_rol: 'SUPERVISOR' }],
    } as never;
    expect(rolActual(datos, 3)).toBe('Supervisora');
    expect(rolActual(datos, null)).toBe('Operadora');
    expect(rolActual({ genero: 'M', roles: [], es_superusuario: true } as never, null)).toBe('Superadministrador');
  });

  it('saca el primer nombre', () => {
    expect(primerNombre('  YESSENIA eliana ')).toBe('Yessenia');
    expect(primerNombre(undefined)).toBe('');
  });
});
