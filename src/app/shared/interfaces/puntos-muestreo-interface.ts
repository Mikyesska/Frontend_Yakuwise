export interface PuntoMuestreoData {
    id_punto_muestreo?: number;
    nombre_punto_muestreo: string;
    orden: number;
    id_etapa: number;
    nombre_etapa?: string;
    id_planta?: number;
    nombre_planta?: string;
    estado: boolean;
    fecha_creacion?: string;
    fecha_modificacion?: string;
}

export interface CreatePuntoMuestreoRequest {
    nombre_punto_muestreo: string;
    orden: number;
    id_etapa: number;
    estado: boolean;
}

export interface PuntoMuestreoResponse {
    id_punto_muestreo: number;
    nombre_punto_muestreo: string;
    orden: number;
    id_etapa: number;
    nombre_etapa: string;
    id_planta: number;
    nombre_planta: string;
    estado: boolean;
    fecha_creacion: string;
    fecha_modificacion: string;
}

export interface PuntosMuestreoListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: PuntoMuestreoResponse[];
}

export interface GetPuntosMuestreoParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
    id_etapa?: number;
    id_planta?: number;
}

/** NORMA: respaldado por una normativa (id_norma). TEC: técnico-operativo de la planta. */
export type FuenteLimite = 'NORMA' | 'TEC';

export interface AsignarParametroRequest {
    id_parametro: number;
    limite_inferior: number | null;
    limite_superior: number | null;
    fuente: FuenteLimite | null;
    id_norma: number | null;
    id_frecuencia: number | null;
    /** Varios horarios con la misma frecuencia (p. ej. Diaria: Mañana, Tarde y Noche). */
    id_horarios: number[];
}
