//Importamos componentes, HTTP y servicios
import { Component, OnInit } from '@angular/core';
import { ExperienciasService, Experiencia } from './services/experiencias.service';
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {

  //Título de la aplicación
  title = 'Huella';
  //Mensaje que indica el estado de conexión con el back
  mensajeBackend = 'Conectando con el backend...';
  //Vector dónde almacenaremos las experiencias recibidas desde la api
  experiencias: Experiencia[] = [];
  //Número total de experiencias recibidas inicializado a 0
  totalExperiencias = 0;
  //Mensaje para informar de errores 
  mensajeError = '';
  //Texto que escribe el usuario en el buscador
  terminoBusqueda = '';


  //Creamos el constructor
  constructor(
    private http: HttpClient,
    private experienciasService: ExperienciasService
  ) {}


  //ngOnInit se ejecuta automáticamente cuando se inicia el componente
  ngOnInit(): void {

    //Comprobamos que el backend y PostgreSQL están conectados
    this.http.get<any>('http://localhost:3000/api/health/db')
      .subscribe({
        next: (respuesta) => {
          this.mensajeBackend = respuesta.mensaje;
        },
        error: () => {
          this.mensajeBackend = 'Error al conectar con el backend';
        }
      });

    //Solicitamos las experiencias almacenadas en PostgreSQL
    this.cargarExperiencias();
  }


  //Creamos la función para cargar las experiencias
  cargarExperiencias(): void {

    this.experienciasService.obtenerExperiencias()
      .subscribe({

        next: (respuesta) => {
          //Guardamos la lista 
          this.experiencias = respuesta.experiencias;
          //Guardamos el número total de experiencias
          this.totalExperiencias = respuesta.total;
          //Limpiamos los mensajes de error
          this.mensajeError = '';
        },

        error: (error) => { //Estructura de errores
          this.mensajeError = 'No se han podido cargar las experiencias.';
          console.error('Error al cargar experiencias:', error);
        }
      });
  }


  //Creamos el mtodo para buscar experiencias
  buscarExperiencias(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.terminoBusqueda = campo.value; //Guardamos el texto introducido por el usuario
  }


  //Obtenemos las experiencias filtradas
  get experienciasFiltradas(): Experiencia[] {
    //Normalizamos el texto de búsqueda
    const busqueda = this.terminoBusqueda
      .trim()
      .toLocaleLowerCase();

    //Si el buscador está vacío, mostramos todas las experiencias
    if (!busqueda) {
      return this.experiencias;
    }

    //Buscams coincidencias en título, descripción y ubicación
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


