export interface ProyectoData {
    id_proyecto: number | undefined;
    nombre_proyecto: string;
    estado: boolean;
    id_cliente: number;
    clientes?: Cliente[];
}

export interface Cliente {
  id_cliente: number;
  nombre_cliente: string;
}

export interface CreateProyectoRequest {
  nombre_proyecto: string;
  estado: boolean;
  id_cliente?: number;
}

export interface ProyectoResponse {
  id_proyecto?: number;
  nombre_proyecto: string;
  estado: boolean;
  id_cliente: number;
  clientes?: Cliente[];             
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
  id_cliente?: number;
}

