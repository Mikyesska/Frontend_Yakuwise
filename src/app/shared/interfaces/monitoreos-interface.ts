import { Foto } from './fotos-interface';

/** Los valores viajan como texto para no perder decimales. */
export interface JornadaLimite {
    limite_inferior: string | null;
    limite_superior: string | null;
    fuente: string;
    fuente_display: string;
}

export interface JornadaRegistro {
    id_monitoreo: number;
    valor: string;
    fuera_de_rango: boolean;
    /** Límites vigentes cuando se registró. */
    limite_inferior: string | null;
    limite_superior: string | null;
    observacion: string;
    usuario: string;
    fecha_monitoreo: string;
    corregido: boolean;
    puede_corregir: boolean;
    foto: Foto | null;
}

export interface JornadaParametro {
    id_parametro_punto_muestreo: number;
    nombre_parametro: string;
    abreviatura: string | null;
    unidad: string;
    nombre_frecuencia: string;
    /** Le toca medirse en la fecha consultada según su frecuencia. */
    programado: boolean;
    /** Rango físicamente posible: fuera de él no se puede guardar. */
    valor_minimo: string | null;
    valor_maximo: string | null;
    valor_anterior: string | null;
    limite: JornadaLimite | null;
    registro: JornadaRegistro | null;
}

export interface JornadaPunto {
    id_punto_muestreo: number;
    nombre_punto_muestreo: string;
    nombre_etapa: string;
    parametros: JornadaParametro[];
}

export interface JornadaHorario {
    id_horario: number;
    nombre_horario: string;
    hora: string;
    puntos: JornadaPunto[];
}

export interface Jornada {
    id_planta: number;
    nombre_planta: string;
    fecha: string;
    hoy: string;
    se_puede_registrar: boolean;
    dias_registro_atrasado: number;
    /** El proyecto de la planta permite adjuntar fotos a las mediciones. */
    fotos_mediciones: boolean;
    horarios: JornadaHorario[];
}

export interface RegistrarMonitoreoRequest {
    fecha: string;
    registros: {
        id_parametro_punto_muestreo: number;
        valor: string;
        observacion: string;
    }[];
}

export interface RegistrarMonitoreoResponse {
    registrados: number;
    fuera_de_rango: number;
    /** Personas a las que se avisó de los valores fuera de límite. */
    avisados: number;
}

export interface CorregirMonitoreoRequest {
    valor: string;
    motivo: string;
}

export interface CorreccionMonitoreo {
    valor_anterior: string;
    valor_nuevo: string;
    motivo: string;
    usuario: string;
    fecha_correccion: string;
}

export interface MonitoreoResponse {
    id_monitoreo: number;
    fecha_programada: string;
    fecha_monitoreo: string;
    nombre_horario: string;
    hora: string;
    nombre_etapa: string;
    nombre_punto_muestreo: string;
    nombre_parametro: string;
    unidad: string;
    valor: string;
    limite_inferior: string | null;
    limite_superior: string | null;
    fuera_de_rango: boolean;
    observacion: string;
    usuario: string;
    correcciones: CorreccionMonitoreo[];
    foto: Foto | null;
}

export interface MonitoreosListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: MonitoreoResponse[];
}

export interface GetMonitoreosParams {
    planta?: number;
    desde?: string;
    hasta?: string;
    fuera_de_rango?: boolean;
    search?: string;
    page?: number;
    page_size?: number;
}
