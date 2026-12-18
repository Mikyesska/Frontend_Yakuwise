export interface PlantaData {
    id_planta?: number;
    nombre_planta: string;
    abreviatura_planta: string;
    descripcion: string;
    estado: boolean;
    tipo_planta: number;
    nombre_tipo_planta?: string;
    proyecto: number;
    nombre_proyecto?: string;
    fecha_creacion?: string;
    fecha_modificacion?: string;
}

export interface CreatePlantaRequest {
    nombre_planta: string;
    abreviatura_planta: string;
    descripcion: string;
    estado: boolean;
    tipo_planta: number;
    proyecto: number;
}

export interface PlantaResponse {
    id_planta: number;
    nombre_planta: string;
    abreviatura_planta: string;
    descripcion: string;
    estado: boolean;
    tipo_planta: number;
    nombre_tipo_planta: string;
    proyecto: number;
    nombre_proyecto: string;
    /** Servicios de fotos del proyecto de la planta. */
    fotos_actividades: boolean;
    fotos_mediciones: boolean;
    fecha_creacion: string;
    fecha_modificacion: string;
}

export interface PlantasListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: PlantaResponse[];
}

export interface GetPlantasParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
    tipo_planta?: number;
    proyecto?: number;
}
