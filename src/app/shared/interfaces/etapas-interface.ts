export interface EtapaData {
    id_etapa?: number;
    nombre_etapa: string;
    orden: number;
    id_planta: number;
    nombre_planta?: string;
    estado: boolean;
    imagen_etapa?: string;
    fecha_creacion?: string;
    fecha_modificacion?: string;
}

export interface CreateEtapaRequest {
    nombre_etapa: string;
    orden: number;
    id_planta: number;
    estado: boolean;
}

export interface EtapaResponse {
    id_etapa: number;
    nombre_etapa: string;
    orden: number;
    id_planta: number;
    nombre_planta: string;
    estado: boolean;
    imagen_etapa: string;
    fecha_creacion: string;
    fecha_modificacion: string;
}

export interface EtapasListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: EtapaResponse[];
}

export interface GetEtapasParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
    id_planta?: number;
}
