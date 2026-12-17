export interface MedicionTendencia {
  id_monitoreo: number;
  fecha: string;
  hora: string;
  nombre_horario: string;
  valor: string;
  /** Límites con que se evaluó la medición: pueden diferir de los actuales. */
  limite_inferior: string | null;
  limite_superior: string | null;
  fuera_de_rango: boolean;
}

export interface ResumenTendencia {
  cantidad: number;
  fuera_de_rango: number;
  minimo: string;
  maximo: string;
  promedio: string;
  ultimo: string;
  ultimo_fuera_de_rango: boolean;
}

export interface SerieTendencia {
  id_parametro: number;
  nombre_parametro: string;
  unidad: string;
  limite: { limite_inferior: string | null; limite_superior: string | null; fuente_display: string } | null;
  resumen: ResumenTendencia | null;
  mediciones: MedicionTendencia[];
}

export interface PuntoTendencia {
  id_punto_muestreo: number;
  nombre_punto_muestreo: string;
  nombre_etapa: string;
  parametros: SerieTendencia[];
}

export interface Tendencias {
  id_planta: number;
  nombre_planta: string;
  desde: string;
  hasta: string;
  puntos: PuntoTendencia[];
}
