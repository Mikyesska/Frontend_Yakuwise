export interface ParametroData {
    id_parametro?: number;
    nombre_parametro: string;
    abreviatura: string | null;
    id_unidad_medida: number;
    nombre_unidad_medida?: string;
    abreviatura_unidad_medida?: string;
    id_tipo_parametro: number;
    /** Rango físicamente posible; null = sin tope. */
    valor_minimo: string | null;
    valor_maximo: string | null;
    nombre_tipo_parametro?: string;
    estado: boolean;
}

export interface CreateParametroRequest {
    nombre_parametro: string;
    abreviatura: string | null;
    id_unidad_medida: number;
    id_tipo_parametro: number;
    /** Rango físicamente posible; null = sin tope. */
    valor_minimo: string | null;
    valor_maximo: string | null;
    estado: boolean;
}

export interface ParametroResponse {
    id_parametro: number;
    nombre_parametro: string;
    abreviatura: string | null;
    id_unidad_medida: number;
    nombre_unidad_medida: string;
    abreviatura_unidad_medida: string;
    id_tipo_parametro: number;
    /** Rango físicamente posible; null = sin tope. */
    valor_minimo: string | null;
    valor_maximo: string | null;
    nombre_tipo_parametro: string;
    estado: boolean;
}

export interface ParametrosListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: ParametroResponse[];
}

export interface GetParametrosParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
    id_unidad_medida?: number;
    id_tipo_parametro?: number;
}
