import { HttpParams } from '@angular/common/http';

/** Filtros a parámetros de consulta, omitiendo los vacíos. */
export function aParametros(filtros: object): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && valor !== '') {
      params = params.set(clave, String(valor));
    }
  }
  return params;
}
