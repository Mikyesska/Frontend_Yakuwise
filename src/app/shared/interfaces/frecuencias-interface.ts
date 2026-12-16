export interface FrecuenciaData {
    id_frecuencia?: number;
    nombre_frecuencia: string;
    abreviatura: string;
    descripcion: string;
    /** 1 = lunes … 7 = domingo. Vacío = sin día fijo. */
    dias_semana: number[];
    estado: boolean;
}

export interface CreateFrecuenciaRequest {
    nombre_frecuencia: string;
    abreviatura: string;
    descripcion: string;
    /** 1 = lunes … 7 = domingo. Vacío = sin día fijo. */
    dias_semana: number[];
    estado: boolean;
}

export interface FrecuenciaResponse {
    id_frecuencia: number;
    nombre_frecuencia: string;
    abreviatura: string;
    descripcion: string;
    /** 1 = lunes … 7 = domingo. Vacío = sin día fijo. */
    dias_semana: number[];
    estado: boolean;
}

export interface FrecuenciasListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: FrecuenciaResponse[];
}

export interface GetFrecuenciasParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
