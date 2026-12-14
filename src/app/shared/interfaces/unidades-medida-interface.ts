export interface UnidadMedidaData {
    id_unidad_medida?: number;
    nombre_unidad_medida: string;
    abreviatura: string;
    estado: boolean;
}

export interface CreateUnidadMedidaRequest {
    nombre_unidad_medida: string;
    abreviatura: string;
    estado: boolean;
}

export interface UnidadMedidaResponse {
    id_unidad_medida: number;
    nombre_unidad_medida: string;
    abreviatura: string;
    estado: boolean;
}

export interface UnidadesMedidaListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: UnidadMedidaResponse[];
}

export interface GetUnidadesMedidaParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
