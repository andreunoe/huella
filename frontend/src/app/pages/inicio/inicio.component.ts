//Importamos componentes de Angular, servicios...
import { Component, OnInit } from '@angular/core';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.component.html',
  styleUrls: ['./inicio.component.scss']
})
export class InicioComponent implements OnInit {

  //Establecemos e iniciamos las variables principales
  title = 'Huella';
  mensajeBackend = 'Conectando con el backend...';
  experiencias: Experiencia[] = [];
  totalExperiencias = 0;
  mensajeError = '';
  terminoBusqueda = '';

  //Creamos el constructor
  constructor(
    private http: HttpClient,
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {

    this.http.get<any>('http://localhost:3000/api/health/db')
      .subscribe({
        next: (respuesta) => {
          this.mensajeBackend = respuesta.mensaje;
        },
        error: () => {
          this.mensajeBackend = 'Error al conectar con el backend';
        }
      });

    this.cargarExperiencias();
  }

  //Creamos la función para cargar las experiencias
  cargarExperiencias(): void {

    this.experienciasService.obtenerExperienciasPublicas()
      .subscribe({

        next: (respuesta) => {
          this.experiencias = respuesta.experiencias;
          this.totalExperiencias = respuesta.total;
          this.mensajeError = '';
        },

        error: (error) => {
          this.mensajeError = 'No se han podido cargar las experiencias.';
          console.error('Error al cargar experiencias:', error);
        }
      });
  }

  buscarExperiencias(evento: Event): void { //Creamos la función para el buscador
    const campo = evento.target as HTMLInputElement;
    this.terminoBusqueda = campo.value;
  }

  get experienciasFiltradas(): Experiencia[] {

    const busqueda = this.terminoBusqueda
      .trim()
      .toLocaleLowerCase();

    if (!busqueda) {
      return this.experiencias;
    }

    return this.experiencias.filter((experiencia) => {

      const titulo = experiencia.titulo || '';
      const descripcion = experiencia.descripcion || '';
      const ubicacion = experiencia.ubicacion || '';

      return (
        titulo.toLocaleLowerCase().includes(busqueda) ||
        descripcion.toLocaleLowerCase().includes(busqueda) ||
        ubicacion.toLocaleLowerCase().includes(busqueda)
      );
    });
  }
}

