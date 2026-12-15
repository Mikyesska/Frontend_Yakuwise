export interface FlujoLimite {
    id_limite_parametro: number;
    limite_inferior: string | null;
    limite_superior: string | null;
    /** null = parámetro técnico-operativo, sin normativa. */
    id_norma: number | null;
    /** Abreviatura de la norma o 'TEC'. */
    fuente: string;
    fuente_display: string;
}

export interface FlujoHorario {
    id_parametro_punto_muestreo: number;
    id_frecuencia: number;
    nombre_frecuencia: string;
    abreviatura_frecuencia: string;
    id_horario: number;
    nombre_horario: string;
    hora: string;
}

export interface FlujoParametro {
    id_parametro: number;
    nombre_parametro: string;
    abreviatura: string | null;
    abreviatura_unidad_medida: string;
    limite: FlujoLimite | null;
    horarios: FlujoHorario[];
}

export interface FlujoPunto {
    id_punto_muestreo: number;
    nombre_punto_muestreo: string;
    orden: number;
    estado: boolean;
    parametros: FlujoParametro[];
}

export interface FlujoEtapa {
    id_etapa: number;
    nombre_etapa: string;
    orden: number;
    estado: boolean;
    imagen_etapa: string;
    puntos: FlujoPunto[];
}

export interface FlujoPlanta {
    id_planta: number;
    nombre_planta: string;
    abreviatura_planta: string;
    nombre_tipo_planta: string;
    nombre_proyecto: string;
    estado: boolean;
    etapas: FlujoEtapa[];
}
