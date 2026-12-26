
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { InicioComponent } from './pages/inicio/inicio.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { LoginComponent } from './pages/login/login.component';
import { NuevaExperienciaComponent } from './pages/nueva-experiencia/nueva-experiencia.component';
import { DetalleExperienciaComponent } from './pages/detalle-experiencia/detalle-experiencia.component';
import { PlanificadasComponent } from './pages/planificadas/planificadas.component';
import { GuardadasComponent } from './pages/guardadas/guardadas.component';
import { MisExperienciasComponent } from './pages/mis-experiencias/mis-experiencias.component';
import { MisColeccionesComponent } from './pages/mis-colecciones/mis-colecciones.component';
import { DetalleColeccionComponent } from './pages/detalle-coleccion/detalle-coleccion.component';
import { MiPerfilComponent } from './pages/mi-perfil/mi-perfil.component';
import { EstadisticasComponent } from './pages/estadisticas/estadisticas.component';
import { ExperienciaEnCursoComponent } from './pages/experiencia-en-curso/experiencia-en-curso.component';
import { ExplorarComponent } from './pages/explorar/explorar.component';

/*const routes: Routes = [
  // Página principal de Huella
  { path: '', component: InicioComponent },

  // Formulario de creación de cuenta
  { path: 'registro', component: RegistroComponent },

  // Inicio de sesión
  { path: 'login', component: LoginComponent },

  // Nueva experiencia
  { path: 'nueva-experiencia', component: NuevaExperienciaComponent },

  // Detalle de una experiencia
  { path: 'experiencia/:id', component: DetalleExperienciaComponent },

  // Experiencias planificadas
  { path: 'planificadas', component: PlanificadasComponent},

  // Experiencias guardadas
  { path: 'guardadas', component: GuardadasComponent },

  // Mis experiencias
  { path: 'mis-experiencias', component: MisExperienciasComponent},

  // Mis colecciones
  { path: 'mis-colecciones', component: MisColeccionesComponent},

  // Mi Perfil
  { path: 'mi-perfil', component: MiPerfilComponent },

  // Estadísticas del usuario
  { path: 'estadisticas', component: EstadisticasComponent },

  // Detalle de una colección
  { path: 'colecciones/:id', component: DetalleColeccionComponent },

  // Pantalla de una experiencia que se está realizando
  { path: 'experiencia-en-curso/:id', component: ExperienciaEnCursoComponent },

  // Página para descubrir experiencias
  { path: 'explorar', component: ExplorarComponent },

  // Cualquier ruta desconocida vuelve al inicio
  { path: '**', redirectTo: '' }
];*/
const routes: Routes = [
  { path: '', component: InicioComponent, title: 'Inicio | Huella' },
  { path: 'registro', component: RegistroComponent, title: 'Registro | Huella' },
  { path: 'login', component: LoginComponent, title: 'Iniciar sesión | Huella' },
  { path: 'nueva-experiencia', component: NuevaExperienciaComponent, title: 'Nueva experiencia | Huella' },
  { path: 'experiencia/:id', component: DetalleExperienciaComponent, title: 'Detalle de experiencia | Huella' },
  { path: 'planificadas', component: PlanificadasComponent, title: 'Planificadas | Huella' },
  { path: 'guardadas', component: GuardadasComponent, title: 'Guardadas | Huella' },
  { path: 'mis-experiencias', component: MisExperienciasComponent, title: 'Mis experiencias | Huella' },
  { path: 'mis-colecciones', component: MisColeccionesComponent, title: 'Mis colecciones | Huella' },
  { path: 'mi-perfil', component: MiPerfilComponent, title: 'Mi perfil | Huella' },
  { path: 'estadisticas', component: EstadisticasComponent, title: 'Estadísticas | Huella' },
  { path: 'colecciones/:id', component: DetalleColeccionComponent, title: 'Detalle de colección | Huella' },
  { path: 'experiencia-en-curso/:id', component: ExperienciaEnCursoComponent, title: 'Experiencia en curso | Huella' },
  { path: 'explorar', component: ExplorarComponent, title: 'Explorar | Huella' },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }


