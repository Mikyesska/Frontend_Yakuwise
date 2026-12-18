import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/pages/login/login-component/login-component';
import { DashboardComponent } from './pages/dashboard/dashboard-component/dashboard-component';
import { HomeComponent } from './pages/home/home-component/home-component';
import { FrontPageComponent } from './core/layout/front-page/front-page-component';
import { WelcomeComponent } from './pages/welcome/welcome-component/welcome-component';
import { RolComponent } from './pages/security/rol/rol-component/rol-component';
import { UsuarioComponent } from './pages/security/usuario/usuario-component/usuario-component';
import { ModuloComponent } from './pages/security/modulo/modulo-component/modulo-component';
import { MenuComponent } from './pages/security/menu/menu-component/menu-component';
import { UpdatePasswordComponent } from './features/auth/pages/update-password/update-password-component/update-password-component';
import { authGuard } from './core/guards/auth.guard';
import { ClienteComponent } from './pages/project/cliente/cliente-component';
import { ContactoComponent } from './pages/project/contacto/contacto-component';
import { ProyectoComponent } from './pages/project/proyecto/proyecto-component';
import { TipoPlantaComponent } from './pages/monitoring/tipo-planta/tipo-planta-component';
import { PlantaComponent } from './pages/monitoring/planta/planta-component';
import { UnidadMedidaComponent } from './pages/monitoring/unidad-medida/unidad-medida-component';
import { TipoParametroComponent } from './pages/monitoring/tipo-parametro/tipo-parametro-component';
import { ParametroComponent } from './pages/monitoring/parametro/parametro-component';
import { FrecuenciaComponent } from './pages/monitoring/frecuencia/frecuencia-component';
import { HorarioComponent } from './pages/monitoring/horario/horario-component';
import { NormaComponent } from './pages/monitoring/norma/norma-component';
import { MonitoreoComponent } from './pages/monitoring/monitoreo/monitoreo-component';
import { AnormalidadComponent } from './pages/monitoring/anormalidad/anormalidad-component';
import { ReporteComponent } from './pages/monitoring/reporte/reporte-component';
import { CumplimientoComponent } from './pages/monitoring/cumplimiento/cumplimiento-component';
import { ActividadComponent } from './pages/monitoring/actividad/actividad-component';
import { TipoActividadComponent } from './pages/monitoring/tipo-actividad/tipo-actividad-component';
import { PerfilComponent } from './pages/perfil/perfil-component';
import { FlujoPlantaComponent } from './pages/monitoring/flujo-planta/flujo-planta-component';

export const routes: Routes = [
  {
    path: 'frontpage',
    component: FrontPageComponent
  },
  {
    path:'login',
    component:LoginComponent
  },
  {
    path: 'update-password',
    component: UpdatePasswordComponent,
    canActivate: [authGuard]
  },
  {
    path: 'home',
    component: HomeComponent,
    canActivate: [authGuard],
    children:[
      {
        path:'welcome',
        component:WelcomeComponent
      },
      {
        path:'perfil',
        component:PerfilComponent
      }
    ]
  },
  {
    path: 'security',
    component: HomeComponent,
    canActivate: [authGuard],
    children:[
      {
        path:'roles',
        component:RolComponent
      },
      {
        path:'usuarios',
        component:UsuarioComponent
      },
      {
        path:'modulos',
        component:ModuloComponent
      },
      {
        path:'menus',
        component:MenuComponent
      }
    ]
  },
  {
    path: 'api',
    component: HomeComponent,
    canActivate: [authGuard],
    children:[
      {
        path:'clientes',
        component:ClienteComponent
      },
      {
        path:'contactos',
        component:ContactoComponent
      },
      {
        path:'proyectos',
        component:ProyectoComponent
      },
      {
        path:'monitoreo/tipos-planta',
        component:TipoPlantaComponent
      },
      {
        path:'monitoreo/plantas',
        component:PlantaComponent
      },
      {
        path:'monitoreo/unidades-medida',
        component:UnidadMedidaComponent
      },
      {
        path:'monitoreo/tipos-parametro',
        component:TipoParametroComponent
      },
      {
        path:'monitoreo/parametros',
        component:ParametroComponent
      },
      {
        path:'monitoreo/plantas/:id/flujo',
        component:FlujoPlantaComponent
      },
      {
        path:'monitoreo/frecuencias-monitoreo',
        component:FrecuenciaComponent
      },
      {
        path:'monitoreo/horarios-monitoreo',
        component:HorarioComponent
      },
      {
        path:'monitoreo/normas',
        component:NormaComponent
      },
      {
        path:'monitoreo/monitoreos',
        component:MonitoreoComponent
      },
      {
        path:'monitoreo/anormalidades',
        component:AnormalidadComponent
      },
      {
        path:'monitoreo/reportes',
        component:ReporteComponent
      },
      {
        path:'monitoreo/cumplimiento',
        component:CumplimientoComponent
      },
      {
        path:'monitoreo/actividades',
        component:ActividadComponent
      },
      {
        path:'monitoreo/tipos-actividad',
        component:TipoActividadComponent
      },
      {
        // Las acciones correctivas se registran dentro de cada anormalidad
        path:'monitoreo/acciones-correctivas',
        redirectTo:'monitoreo/anormalidades'
      },
      // {
      //   path:'menus',
      //   component:MenuComponent
      // }
    ]
  },
  {
    path:'dashboard',
    component:DashboardComponent,
    canActivate: [authGuard]
  },
  {
    path:'**',
    redirectTo:'/frontpage'
  }
];
