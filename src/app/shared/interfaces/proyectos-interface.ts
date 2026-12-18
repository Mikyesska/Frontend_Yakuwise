export interface ProyectoData {
    id_proyecto?: number;
    nombre_proyecto: string;
    estado: boolean;
    id_cliente: number;
    nombre_cliente?: string;
    fotos_actividades?: boolean;
    fotos_mediciones?: boolean;
    fecha_creacion?: string;
    fecha_modificacion?: string;
}

export interface CreateProyectoRequest {
    nombre_proyecto: string;
    estado: boolean;
    id_cliente: number;
    /** Solo el superadministrador las cambia. */
    fotos_actividades?: boolean;
    fotos_mediciones?: boolean;
}

export interface ProyectoResponse {
    id_proyecto: number;
    nombre_proyecto: string;
    estado: boolean;
    id_cliente: number;
    nombre_cliente: string;
    fotos_actividades: boolean;
    fotos_mediciones: boolean;
    fecha_creacion: string;
    fecha_modificacion: string;
}

export interface ProyectosListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: ProyectoResponse[];
}

export interface GetProyectosParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
    id_cliente?: number;
}
