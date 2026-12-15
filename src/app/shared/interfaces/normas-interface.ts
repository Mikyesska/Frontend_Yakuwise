export interface NormaData {
    id_norma?: number;
    nombre_norma: string;
    abreviatura: string;
    descripcion: string;
    estado: boolean;
}

export interface CreateNormaRequest {
    nombre_norma: string;
    abreviatura: string;
    descripcion: string;
    estado: boolean;
}

export interface NormaResponse {
    id_norma: number;
    nombre_norma: string;
    abreviatura: string;
    descripcion: string;
    estado: boolean;
}

export interface NormasListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: NormaResponse[];
}

export interface GetNormasParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
