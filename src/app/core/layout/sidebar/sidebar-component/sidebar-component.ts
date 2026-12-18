import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { SidebarService } from '../../../../shared/services/sidebar.service';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from "@angular/router";
import { AuthService } from '../../../../core/services/auth.service';
import { LoginResponse } from '../../../../shared/interfaces/login-interface';
import { Subscription } from 'rxjs';
import { SubtitlePipe } from '../../../../shared/pipes/subtitle-pipe';

@Component({
  selector: 'app-sidebar-component',
  imports: [CommonModule, RouterLink, RouterLinkActive, TitleCasePipe, SubtitlePipe],
  templateUrl: './sidebar-component.html',
  styleUrl: './sidebar-component.scss'
})
export class SidebarComponent implements OnInit, OnDestroy {

  // Inyectamos el servicio (usamos protected para que el HTML lo vea)
  protected sidebarService = inject(SidebarService);
  private readonly authService = inject(AuthService);

  readonly anio = new Date().getFullYear();
  userData: LoginResponse['data'] | null = null;
  selectedRoleId: number | null = null;
  private roleSubscription: Subscription | null = null;
  private userDataSubscription: Subscription | null = null;

  ngOnInit() {
    this.userData = this.authService.getUserData();
    
    if (this.userData) {
      this.selectedRoleId = this.authService.getSelectedRole();
      if (!this.selectedRoleId) {
        this.selectedRoleId = this.authService.getDefaultRole(this.userData);
        this.authService.saveSelectedRole(this.selectedRoleId);
      }
    }

    // Subscribe to userData changes
    this.userDataSubscription = this.authService.userData$.subscribe(userData => {
      this.userData = userData;
      if (userData) {
        this.selectedRoleId = this.authService.getSelectedRole();
        if (!this.selectedRoleId) {
          this.selectedRoleId = this.authService.getDefaultRole(userData);
          this.authService.saveSelectedRole(this.selectedRoleId);
        }
      }
    });

    // Subscribe to role changes
    this.roleSubscription = this.authService.selectedRole$.subscribe(roleId => {
      // Protect against null roleId - if null, get it from localStorage
      if (roleId === null) {
        const savedRoleId = this.authService.getSelectedRole();
        if (savedRoleId) {
          this.selectedRoleId = savedRoleId;
        }
      } else {
        this.selectedRoleId = roleId;
      }
    });
  }

  ngOnDestroy() {
    if (this.roleSubscription) {
      this.roleSubscription.unsubscribe();
    }
    if (this.userDataSubscription) {
      this.userDataSubscription.unsubscribe();
    }
  }

  // Verificar si el usuario tiene acceso a un menú basado en el rol seleccionado
  hasMenuAccess(menuRoles: { id_rol: number; nombre_rol: string }[] | undefined): boolean {
    // El superadmin ve todos los menús, sea cual sea el rol elegido
    if (this.userData?.es_superusuario) return true;
    if (!menuRoles || menuRoles.length === 0) return false;
    return menuRoles.some(role => role.id_rol === this.selectedRoleId);
  }

  // Filtrar menús que el usuario puede ver
  getFilteredMenus(menus: any[]) {
    return menus.filter(menu => 
      menu.estado && 
      this.hasMenuAccess(menu.roles)
    );
  }

  // Obtener menús de nivel 1 (sin dependencia)
  getLevel1Menus(menus: any[]) {
    return this.getFilteredMenus(menus).filter(menu => menu.nivel === 1 && !menu.id_depende);
  }

  // Obtener menús de nivel 2 (con dependencia)
  getLevel2Menus(menus: any[], parentId: number) {
    return this.getFilteredMenus(menus).filter(menu => menu.nivel === 2 && menu.id_depende === parentId);
  }

  // Íconos (Material Icons) por palabra clave del nombre, sin tildes ni mayúsculas.
  // Gana la primera coincidencia: los "Tipos de ..." van antes que su menú principal.
  private readonly menuIcons = [
    // Tipos de ...
    { keywords: ['tipos de parametro'], icon: 'M12 2l-5.5 9h11L12 2zm0 3.84L13.93 9h-3.87L12 5.84zM17.5 13c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zm0 7c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5zM3 21.5h8v-8H3v8zm2-6h4v4H5v-4z' },
    { keywords: ['tipos de planta'], icon: 'M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z' },
    { keywords: ['tipos de actividad'], icon: 'M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16zM16 17H5V7h11l3.55 5L16 17z' },
    { keywords: ['tipos de error', 'error'], icon: 'M11 15h2v2h-2zm0-8h2v6h-2zm.99-5C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8z' },
    // Seguridad
    { keywords: ['rol', 'role'], icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z' },
    { keywords: ['usuario', 'user'], icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4s-4 1.79-4 4s1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
    { keywords: ['modulo', 'module'], icon: 'M4 11h5V5H4v6zm0 7h5v-6H4v6zm6 0h5v-6h-5v6zm6 0h5v-6h-5v6zm-6-7h5V5h-5v6zm6-6v6h5V5h-5z' },
    { keywords: ['menu'], icon: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z' },
    // Proyecto
    { keywords: ['cliente', 'client'], icon: 'M1,20V16q0-0.85 0.59-1.43T3,14H6.28q0.5,0 0.95,0.25t0.72,0.67q0.73,0.98 1.79,1.53T12,17q1.23,0 2.29-0.55t1.76-1.53q0.32-0.42 0.76-0.67T17.73,14H21q0.85,0 1.43,0.57T23,16v4H16V17.73q-0.88,0.63-1.89,0.95T12,19q-1.07,0-2.1-0.34T8,17.7V20H1Zm11-4q-0.95,0-1.8-0.44T8.78,14.35q-0.43-0.63-1.06-0.99T6.33,13q0.55-0.93 2.33-1.46T12,11t3.35,0.54T17.68,13q-0.73,0-1.38,0.36q-0.65,0.36-1.07,0.99q-0.55,0.8-1.4,1.22T12,16ZM4,13q-1.25,0-2.13-0.88T1,10Q1,8.73 1.88,7.86T4,7Q5.28,7 6.14,7.86T7,10q0,1.25-0.86,2.13T4,13Zm16,0q-1.25,0-2.13-0.88T17,10q0-1.28 0.88-2.14T20,7q1.28,0 2.14,0.86T23,10q0,1.25-0.86,2.13T20,13Zm-8-3q-1.25,0-2.13-0.88T9,7Q9,5.72 9.88,4.86T12,4q1.28,0 2.14,0.86Q15,5.72 15,7q0,1.25-0.86,2.13T12,10Z' },
    { keywords: ['contacto', 'contact'], icon: 'M19 2H5c-.55 0-1 .45-1 1v4H2v2h2v2H2v2h2v2H2v2h2v4c0 .55.45 1 1 1h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2m-6.5 5C13.93 7 15 8.07 15 9.5S13.93 12 12.5 12S10 10.93 10 9.5S11.07 7 12.5 7M17 17H8v-1c0-1.66 1.34-3 3-3h3c1.66 0 3 1.34 3 3z' },
    { keywords: ['proyecto', 'project'], icon: 'M5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H9.2q0.32-0.9 1.09-1.45T12,1t1.71,0.55T14.8,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19Zm2-2h7V15H7v2Zm0-4H17V11H7v2ZM7,9H17V7H7V9Zm5.54-4.96q0.21-0.21 0.21-0.54q0-0.33-0.21-0.54T12,2.75T11.46,2.96T11.25,3.5q0,0.32 0.21,0.54T12,4.25t0.54-0.21ZM5,19V5V19Z' },
    // Monitoreo de parámetros
    { keywords: ['frecuencia'], icon: 'M21 10.12h-6.78l2.74-2.82c-2.73-2.7-7.15-2.8-9.88-.1-2.73 2.71-2.73 7.08 0 9.79s7.15 2.71 9.88 0C18.32 15.65 19 14.08 19 12.1h2c0 1.98-.88 4.55-2.64 6.29-3.51 3.48-9.21 3.48-12.72 0-3.5-3.47-3.53-9.11-.02-12.58s9.14-3.47 12.65 0L21 3v7.12zM12.5 8v4.25l3.5 2.08-.72 1.21L11 13V8h1.5z' },
    { keywords: ['horario'], icon: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z' },
    { keywords: ['unidad'], icon: 'M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H3V8h2v4h2V8h2v4h2V8h2v4h2V8h2v4h2V8h2v8z' },
    { keywords: ['parametro'], icon: 'M19.8 18.4L14 10.67V6.5l1.35-1.69c.26-.33.03-.81-.39-.81H9.04c-.42 0-.65.48-.39.81L10 6.5v4.17L4.2 18.4c-.49.66-.02 1.6.8 1.6h14c.82 0 1.29-.94.8-1.6z' },
    { keywords: ['planta'], icon: 'M22 22H2V10l7-3v2l5-2v3h3l1-8h3l1 8v12zM12 9.95l-5 2V10l-3 1.32V20h16v-8h-8V9.95zM11 18h2v-4h-2v4zm-4 0h2v-4H7v4zm10-4h-2v4h2v-4z' },
    // Antes que 'norma': "anormalidades" también la contiene
    { keywords: ['anormalidad'], icon: 'M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z' },
    { keywords: ['norma'], icon: 'M1 21h12v2H1v-2zM5.24 8.07l2.83-2.83 14.14 14.14-2.83 2.83L5.24 8.07zM12.32 1l5.66 5.66-2.83 2.83-5.66-5.66L12.32 1zM3.83 9.48l5.66 5.66-2.83 2.83L1 12.31l2.83-2.83z' },
    { keywords: ['monitoreos'], icon: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m-7 0c.55 0 1 .45 1 1s-.45 1-1 1s-1-.45-1-1s.45-1 1-1m-2 14l-4-4l1.41-1.41L10 14.17l6.59-6.59L18 9z' },
    { keywords: ['actividad'], icon: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m-7 0c.55 0 1 .45 1 1s-.45 1-1 1s-1-.45-1-1s.45-1 1-1m2 14H7v-2h7zm3-4H7v-2h10zm0-4H7V7h10z' },
    // Seguimiento y control
    { keywords: ['correctiva'], icon: 'M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z' },
    { keywords: ['cumplimiento'], icon: 'M23 12l-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69zm-12.91 4.72l-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z' },
    { keywords: ['reporte'], icon: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z' },
  ];

  // Ícono genérico (engranaje) para menús nuevos sin ícono propio
  private readonly defaultIcon = 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z';

  // Íconos de los módulos (antes todos llevaban el mismo)
  private readonly moduleIcons = [
    { keywords: ['seguridad'], icon: 'M6 8c0-2.21 1.79-4 4-4s4 1.79 4 4s-1.79 4-4 4s-4-1.79-4-4m6 10.2c0-.96.5-1.86 1.2-2.46v-.24c0-.39.07-.76.18-1.12c-1.03-.24-2.17-.38-3.38-.38c-4.42 0-8 1.79-8 4v2h10zm10 .1v3.5c0 .6-.6 1.2-1.3 1.2h-5.5c-.6 0-1.2-.6-1.2-1.3v-3.5c0-.6.6-1.2 1.2-1.2v-1.5c0-1.4 1.4-2.5 2.8-2.5s2.8 1.1 2.8 2.5V17c.6 0 1.2.6 1.2 1.3m-2.5-2.8c0-.8-.7-1.3-1.5-1.3s-1.5.5-1.5 1.3V17h3z' },
    { keywords: ['proyecto'], icon: 'M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z' },
    { keywords: ['monitoreo'], icon: 'M12 2c-5.33 4.55-8 8.48-8 11.8 0 4.98 3.8 8.2 8 8.2s8-3.22 8-8.2c0-3.32-2.67-7.25-8-11.8zm0 18c-3.35 0-6-2.57-6-6.2 0-2.34 1.95-5.44 6-9.14 4.05 3.7 6 6.79 6 9.14 0 3.63-2.65 6.2-6 6.2z' },
    { keywords: ['seguimiento', 'control'], icon: 'M21 8c-1.45 0-2.26 1.44-1.93 2.51l-3.55 3.56c-.3-.09-.74-.09-1.04 0l-2.55-2.55C12.27 10.45 11.46 9 10 9c-1.45 0-2.27 1.44-1.93 2.52l-4.56 4.55C2.44 15.74 1 16.55 1 18c0 1.1.9 2 2 2 1.45 0 2.26-1.44 1.93-2.51l4.55-4.56c.3.09.74.09 1.04 0l2.55 2.55C12.73 16.55 13.54 18 15 18c1.45 0 2.27-1.44 1.93-2.52l3.56-3.55c1.07.33 2.51-.48 2.51-1.93 0-1.1-.9-2-2-2z' },
  ];

  private buscarIcono(nombre: string, iconos: { keywords: string[]; icon: string }[]): string | undefined {
    // Sin tildes: "Módulos" debe coincidir con "modulo"
    const texto = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return iconos.find(item => item.keywords.some(keyword => texto.includes(keyword)))?.icon;
  }

  // Obtener icono según el nombre del menú
  getMenuIcon(menuName: string): string {
    return this.buscarIcono(menuName, this.menuIcons) ?? this.defaultIcon;
  }

  getModuleIcon(moduleName: string): string {
    return this.buscarIcono(moduleName, this.moduleIcons) ?? this.defaultIcon;
  }

  // Cerrar sidebar en móvil al seleccionar un menú
  closeSidebarOnMobile(): void {
    if (this.sidebarService.isMobile()) {
      this.sidebarService.close();
    }
  }

}
