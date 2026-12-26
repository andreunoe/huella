import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { RegistroComponent } from './pages/registro/registro.component';
import { FormsModule } from '@angular/forms';
import { InicioComponent } from './pages/inicio/inicio.component';
import { HeaderComponent } from './shared/header/header.component';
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
import { FooterComponent } from './shared/footer/footer.component';
import { MapaRecorridoComponent } from './shared/mapa-recorrido/mapa-recorrido.component';
import { MapaExperienciasCercanasComponent } from './shared/mapa-experiencias-cercanas/mapa-experiencias-cercanas.component';
import { ExplorarComponent } from './pages/explorar/explorar.component';
import { MapaHuellaColectivaComponent } from './components/mapa-huella-colectiva/mapa-huella-colectiva.component';

@NgModule({
  declarations: [
    AppComponent,
    RegistroComponent,
    InicioComponent,
    HeaderComponent,
    LoginComponent,
    NuevaExperienciaComponent,
    DetalleExperienciaComponent,
    PlanificadasComponent,
    GuardadasComponent,
    MisExperienciasComponent,
    MisColeccionesComponent,
    DetalleColeccionComponent,
    MiPerfilComponent,
    EstadisticasComponent,
    ExperienciaEnCursoComponent,
    FooterComponent,
    MapaRecorridoComponent,
    //MapaRecorridoComponent,
    MapaExperienciasCercanasComponent,
    ExplorarComponent,
    MapaHuellaColectivaComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
