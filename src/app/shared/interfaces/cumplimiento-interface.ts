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

export interface Cumplimiento {
  desde: string;
  hasta: string;
  resumen: IndicadoresCumplimiento & { proyectos: number; plantas: number };
  proyectos: ProyectoCumplimiento[];
}
