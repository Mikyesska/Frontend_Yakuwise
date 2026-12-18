import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})

export class ApiConfigService {
  // URL base del servidor API
  private readonly baseUrl = signal('http://127.0.0.1:8000');

  // Endpoint específico para roles
  readonly rolesEndpoint = signal(`${this.baseUrl()}/security/roles/`);

  // Endpoint específico para módulos
  readonly modulosEndpoint = signal(`${this.baseUrl()}/security/modulos/`);

  // Endpoint específico para menús
  readonly menusEndpoint = signal(`${this.baseUrl()}/security/menus/`);

  // Endpoint específico para usuarios
  readonly usersEndpoint = signal(`${this.baseUrl()}/security/usuarios/`);

  // Endpoint específico para tipos de documento
  readonly tiposDocumentoEndpoint = signal(`${this.baseUrl()}/security/tipos-documento/`);

  // Endpoint específico para restablecer contraseña
  readonly resetPasswordEndpoint = signal(`${this.baseUrl()}/security/reset-password/`);

  // Endpoint específico para login
  readonly loginEndpoint = signal(`${this.baseUrl()}/security/login/`);

  // Endpoint específico para actualizar contraseña
  readonly updatePasswordEndpoint = signal(`${this.baseUrl()}/security/update-password/`);

  // Endpoint específico para restablecer contraseña por correo
  readonly resetPasswordCorreoEndpoint = signal(`${this.baseUrl()}/security/reset-password-correo/`);

  // Endpoint específico para logout
  readonly logoutEndpoint = signal(`${this.baseUrl()}/security/logout/`);

  // Endpoint específico para obtener datos del usuario actual
  readonly currentUserEndpoint = signal(`${this.baseUrl()}/security/me/`);

  // Endpoint específico para el perfil de quien inició sesión
  readonly perfilEndpoint = signal(`${this.baseUrl()}/security/perfil/`);

  // Endpoint específico para rol-menus
  readonly rolMenusEndpoint = signal(`${this.baseUrl()}/security/rol-menus/`);

  // Endpoint específico para clientes
  readonly clientesEndpoint = signal(`${this.baseUrl()}/api/clientes/`);

  // Endpoint específico para contactos
  readonly contactosEndpoint = signal(`${this.baseUrl()}/api/contactos/`);
  
  // Endpoint específico para proyectos
  readonly proyectosEndpoint = signal(`${this.baseUrl()}/api/proyectos/`);

  // Endpoint específico para tipos de planta
  readonly tiposPlantaEndpoint = signal(`${this.baseUrl()}/api/monitoreo/tipos-planta/`);

  // Endpoint específico para plantas
  readonly plantasEndpoint = signal(`${this.baseUrl()}/api/monitoreo/plantas/`);

  // Endpoint específico para unidades de medida
  readonly unidadesMedidaEndpoint = signal(`${this.baseUrl()}/api/monitoreo/unidades-medida/`);

  // Endpoint específico para tipos de parámetro
  readonly tiposParametroEndpoint = signal(`${this.baseUrl()}/api/monitoreo/tipos-parametro/`);

  // Endpoint específico para parámetros
  readonly parametrosEndpoint = signal(`${this.baseUrl()}/api/monitoreo/parametros/`);

  // Endpoint específico para etapas
  readonly etapasEndpoint = signal(`${this.baseUrl()}/api/monitoreo/etapas/`);

  // Endpoint específico para puntos de muestreo
  readonly puntosMuestreoEndpoint = signal(`${this.baseUrl()}/api/monitoreo/puntos-muestreo/`);

  // Endpoint específico para parámetros por punto de muestreo (horarios de medición)
  readonly parametrosPuntoMuestreoEndpoint = signal(`${this.baseUrl()}/api/monitoreo/parametros-punto-muestreo/`);

  // Endpoint específico para frecuencias de monitoreo
  readonly frecuenciasEndpoint = signal(`${this.baseUrl()}/api/monitoreo/frecuencias-monitoreo/`);

  // Endpoint específico para horarios de monitoreo
  readonly horariosEndpoint = signal(`${this.baseUrl()}/api/monitoreo/horarios-monitoreo/`);

  // Endpoint específico para normas
  readonly normasEndpoint = signal(`${this.baseUrl()}/api/monitoreo/normas/`);

  // Endpoint específico para el registro de monitoreo
  readonly monitoreosEndpoint = signal(`${this.baseUrl()}/api/monitoreo/monitoreos/`);

  // Endpoint específico para gráficos de tendencia
  readonly tendenciasEndpoint = signal(`${this.baseUrl()}/api/monitoreo/tendencias/`);

  // Endpoint específico para anormalidades
  readonly anormalidadesEndpoint = signal(`${this.baseUrl()}/api/monitoreo/anormalidades/`);

  // Endpoint específico para los avisos del usuario
  readonly notificacionesEndpoint = signal(`${this.baseUrl()}/api/monitoreo/notificaciones/`);

  // Endpoint específico para tipos de actividad
  readonly tiposActividadEndpoint = signal(`${this.baseUrl()}/api/monitoreo/tipos-actividad/`);

  // Endpoint específico para la bitácora de actividades
  readonly actividadesEndpoint = signal(`${this.baseUrl()}/api/monitoreo/actividades/`);

  
  // Método para obtener la URL base
  getBaseUrl(): string {
    return this.baseUrl();
  }

  // Método para construir URLs completas
  buildUrl(endpoint: string): string {
    return `${this.baseUrl()}${endpoint}`;
  }
}
