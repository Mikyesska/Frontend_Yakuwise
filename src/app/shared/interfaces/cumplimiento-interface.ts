import { AnormalidadResponse } from './anormalidades-interface';

/** Indicadores de cumplimiento de límites permisibles en un periodo. */
export interface IndicadoresCumplimiento {
  mediciones: number;
  /** Mediciones que tenían límite al registrarse. */
  evaluadas: number;
  fuera_de_limite: number;
  /** % de las evaluadas que quedaron dentro del límite; null si no hubo ninguna. */
  cumplimiento: number | null;
  /** Abiertas hoy (pendientes o en atención), sin importar el periodo. */
  anormalidades_abiertas: number;
}

export interface PlantaCumplimiento extends IndicadoresCumplimiento {
  id_planta: number;
  nombre_planta: string;
  nombre_tipo_planta: string;
  ultima_medicion: string | null;
}

export interface ParametroCritico {
  id_parametro: number;
  nombre_parametro: string;
  fuera_de_limite: number;
}

export interface ProyectoCumplimiento extends IndicadoresCumplimiento {
  id_proyecto: number;
  nombre_proyecto: string;
  nombre_cliente: string;
  plantas: PlantaCumplimiento[];
  parametros_criticos: ParametroCritico[];
}

/** Cómo se gestionaron las anormalidades detectadas en el periodo (estado actual). */
export interface IndicadoresGestion {
  detectadas: number;
  pendientes: number;
  en_atencion: number;
  cerradas: number;
  porcentaje_cerradas: number | null;
  /** Detectadas que aún no tienen ninguna acción correctiva. */
  sin_acciones: number;
  /** Promedio de horas desde la detección hasta la primera acción; null si no hubo acciones. */
  horas_primera_accion: number | null;
  /** Promedio de horas desde la detección hasta el cierre; null si no se cerró ninguna. */
  horas_cierre: number | null;
}

export interface PlantaGestion extends IndicadoresGestion {
  id_planta: number;
  nombre_planta: string;
  nombre_proyecto: string;
}

export interface GestionAnormalidades {
  resumen: IndicadoresGestion;
  plantas: PlantaGestion[];
  /** Las más recientes del periodo, con su seguimiento (hasta 100). */
  anormalidades: AnormalidadResponse[];
  total_listadas: number;
}

export interface Cumplimiento {
  desde: string;
  hasta: string;
  resumen: IndicadoresCumplimiento & { proyectos: number; plantas: number };
  proyectos: ProyectoCumplimiento[];
  gestion_anormalidades: GestionAnormalidades;
}
