import { MonitoreoResponse } from './monitoreos-interface';

export type EstadoAnormalidad = 'PENDIENTE' | 'EN_ATENCION' | 'CERRADA';

export interface AccionCorrectiva {
    id_accion_correctiva: number;
    descripcion: string;
    /** Cuándo se hizo; fecha_creacion es cuándo se anotó. */
    fecha_accion_correctiva: string;
    fecha_creacion: string;
    usuario: string;
}

export interface AnormalidadResponse {
    id_anormalidad: number;
    fecha_anormalidad: string;
    tipo_error: string;
    estado: EstadoAnormalidad;
    estado_display: string;
    fecha_cierre: string | null;
    nombre_proyecto: string;
    nombre_planta: string;
    medicion: MonitoreoResponse;
    acciones: AccionCorrectiva[];
}

export interface AnormalidadesListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: AnormalidadResponse[];
}

export interface GetAnormalidadesParams {
    estado?: EstadoAnormalidad | '';
    proyecto?: number;
    desde?: string;
    hasta?: string;
    search?: string;
    page?: number;
    page_size?: number;
}

export type ResumenAnormalidades = Record<EstadoAnormalidad, number>;

export interface RegistrarAccionRequest {
    descripcion: string;
    /** Sin fecha, el servidor usa el momento actual. */
    fecha?: string;
    cerrar: boolean;
}

export interface Notificacion {
    id_notificacion: number;
    id_anormalidad: number;
    titulo: string;
    detalle: string;
    leida: boolean;
    fecha_creacion: string;
}

export interface NotificacionesResponse {
    count: number;
    no_leidas: number;
    results: Notificacion[];
}
