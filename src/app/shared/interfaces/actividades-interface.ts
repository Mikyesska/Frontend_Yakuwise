import { Foto } from './fotos-interface';

export interface FotoActividad extends Foto {
    id_foto_actividad: number;
}

export interface Actividad {
    id_actividad: number;
    id_planta: number;
    nombre_planta: string;
    id_tipo_actividad: number;
    nombre_tipo_actividad: string;
    descripcion: string;
    fecha_actividad: string;
    fecha_registro: string;
    usuario: string | null;
    fotos: FotoActividad[];
    /** El proyecto exige al menos una foto por actividad. */
    fotos_requeridas: boolean;
    puede_editar: boolean;
}

export interface ActividadRequest {
    id_planta: number;
    id_tipo_actividad: number;
    descripcion: string;
    fecha_actividad: string;
}

export interface ActividadesListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: Actividad[];
}

export interface GetActividadesParams {
    planta?: number;
    tipo?: number;
    desde?: string;
    hasta?: string;
    search?: string;
    page?: number;
    page_size?: number;
}

export interface TipoActividadData {
    id_tipo_actividad?: number;
    nombre_tipo_actividad: string;
    descripcion: string;
    estado: boolean;
}

export interface TipoActividadResponse {
    id_tipo_actividad: number;
    nombre_tipo_actividad: string;
    descripcion: string;
    estado: boolean;
}

export interface TiposActividadListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: TipoActividadResponse[];
}

export interface GetTiposActividadParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
