/*import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RegistroComponent } from './pages/registro/registro.component';

const routes: Routes = [
  { path: 'registro', component: RegistroComponent }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }*/


import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { InicioComponent } from './pages/inicio/inicio.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { LoginComponent } from './pages/login/login.component';
import { NuevaExperienciaComponent } from './pages/nueva-experiencia/nueva-experiencia.component';

const routes: Routes = [
  // Página principal de Huella
  { path: '', component: InicioComponent },

  // Formulario de creación de cuenta
  { path: 'registro', component: RegistroComponent },

  // Inicio de sesión
  { path: 'login', component: LoginComponent },

  // Nueva experiencia
  { path: 'nueva-experiencia', component: NuevaExperienciaComponent },

  // Cualquier ruta desconocida vuelve al inicio
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }


