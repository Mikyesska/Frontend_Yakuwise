export interface HorarioData {
    id_horario?: number;
    nombre_horario: string;
    abreviatura_horario: string;
    descripcion_horario: string;
    hora: string;
    estado: boolean;
}

export interface CreateHorarioRequest {
    nombre_horario: string;
    abreviatura_horario: string;
    descripcion_horario: string;
    hora: string;
    estado: boolean;
}

export interface HorarioResponse {
    id_horario: number;
    nombre_horario: string;
    abreviatura_horario: string;
    descripcion_horario: string;
    hora: string;
    estado: boolean;
}

export interface HorariosListResponse {
    count: number;
    next: string | null;
    previous: string | null;
    results: HorarioResponse[];
}

export interface GetHorariosParams {
    search?: string;
    ordering?: string;
    page?: number;
    page_size?: number;
    estado?: boolean;
}
