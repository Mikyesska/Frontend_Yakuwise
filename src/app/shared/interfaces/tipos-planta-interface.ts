export interface TipoPlantaData {
    id_tipo_planta?: number;
    nombre_tipo_planta: string;
    estado: boolean;
}

export interface CreateTipoPlantaRequest {
    nombre_tipo_planta: string;
    estado: boolean;
}

export interface TipoPlantaResponse {
    id_tipo_planta: number;
    nombre_tipo_planta: string;
    estado: boolean;
}

export interface TiposPlantaListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TipoPlantaResponse[];
}

export interface GetTiposPlantaParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
