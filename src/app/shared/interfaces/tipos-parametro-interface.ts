export interface TipoParametroData {
    id_tipo_parametro?: number;
    nombre_tipo_parametro: string;
    estado: boolean;
}

export interface CreateTipoParametroRequest {
    nombre_tipo_parametro: string;
    estado: boolean;
}

export interface TipoParametroResponse {
    id_tipo_parametro: number;
    nombre_tipo_parametro: string;
    estado: boolean;
}

export interface TiposParametroListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TipoParametroResponse[];
}

export interface GetTiposParametroParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
