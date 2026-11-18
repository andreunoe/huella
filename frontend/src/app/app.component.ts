// Importamos Component para definir el componente Angular
// y OnInit para ejecutar código cuando se inicializa.
/*import { Component, OnInit } from '@angular/core';

// Importamos el servicio que hemos creado para consultar experiencias.
import { ExperienciasService, Experiencia } from './services/experiencias.service';

// Importamos HttpClient para comprobar la conexión con el backend.
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {

  // Título de la aplicación.
  title = 'Huella';

  // Mensaje que indica el estado de conexión con el backend.
  mensajeBackend = 'Conectando con el backend...';

  // Array donde almacenaremos las experiencias recibidas desde la API.
  // Empieza vacío porque todavía no hemos realizado la consulta.
  experiencias: Experiencia[] = [];

  // Número total de experiencias recibidas.
  totalExperiencias = 0;

  // Mensaje para informar de posibles errores al cargar experiencias.
  mensajeError = '';


  // CONSTRUCTOR
  // Inyectamos HttpClient para comprobar la conexión con el backend
  // e inyectamos ExperienciasService para obtener las experiencias.
  constructor(
    private http: HttpClient,
    private experienciasService: ExperienciasService
  ) {}


  // ngOnInit se ejecuta automáticamente cuando se inicia el componente.
  ngOnInit(): void {

    // Comprobamos que el backend y PostgreSQL están conectados.
    this.http.get<any>('http://localhost:3000/api/health/db')
      .subscribe({
        next: (respuesta) => {

          // Guardamos el mensaje recibido del backend.
          this.mensajeBackend = respuesta.mensaje;
        },
        error: () => {

          // Mostramos un mensaje si falla la conexión.
          this.mensajeBackend = 'Error al conectar con el backend';
        }
      });

    // Una vez iniciada la comprobación, solicitamos las experiencias.
    this.cargarExperiencias();
  }


  // MÉTODO PARA CARGAR LAS EXPERIENCIAS
  cargarExperiencias(): void {

    // Llamamos al método del servicio que consulta la API REST.
    this.experienciasService.obtenerExperiencias()
      .subscribe({

        // Se ejecuta cuando recibimos correctamente la respuesta.
        next: (respuesta) => {

          // Guardamos la lista de experiencias recibidas.
          this.experiencias = respuesta.experiencias;

          // Guardamos el número total de experiencias.
          this.totalExperiencias = respuesta.total;

          // Limpiamos cualquier mensaje de error anterior.
          this.mensajeError = '';
        },

        // Se ejecuta si ocurre un error durante la consulta.
        error: (error) => {

          // Mostramos un mensaje de error en la pantalla.
          this.mensajeError = 'No se han podido cargar las experiencias.';

          // Registramos el detalle del error en la consola.
          console.error('Error al cargar experiencias:', error);
        }
      });
  }
}*/


// Importamos Component para definir el componente Angular
// y OnInit para ejecutar código cuando se inicializa.
import { Component, OnInit } from '@angular/core';

// Importamos el servicio que hemos creado para consultar experiencias.
import { ExperienciasService, Experiencia } from './services/experiencias.service';

// Importamos HttpClient para comprobar la conexión con el backend.
import { HttpClient } from '@angular/common/http';


@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {

  // Título de la aplicación.
  title = 'Huella';

  // Mensaje que indica el estado de conexión con el backend.
  mensajeBackend = 'Conectando con el backend...';

  // Array donde almacenaremos las experiencias recibidas desde la API.
  experiencias: Experiencia[] = [];

  // Número total de experiencias recibidas.
  totalExperiencias = 0;

  // Mensaje para informar de posibles errores al cargar experiencias.
  mensajeError = '';

  // Texto que escribe el usuario en el buscador.
  terminoBusqueda = '';


  // CONSTRUCTOR
  constructor(
    private http: HttpClient,
    private experienciasService: ExperienciasService
  ) {}


  // ngOnInit se ejecuta automáticamente cuando se inicia el componente.
  ngOnInit(): void {

    // Comprobamos que el backend y PostgreSQL están conectados.
    this.http.get<any>('http://localhost:3000/api/health/db')
      .subscribe({
        next: (respuesta) => {
          this.mensajeBackend = respuesta.mensaje;
        },
        error: () => {
          this.mensajeBackend = 'Error al conectar con el backend';
        }
      });

    // Solicitamos las experiencias almacenadas en PostgreSQL.
    this.cargarExperiencias();
  }


  // MÉTODO PARA CARGAR LAS EXPERIENCIAS
  cargarExperiencias(): void {

    this.experienciasService.obtenerExperiencias()
      .subscribe({

        next: (respuesta) => {

          // Guardamos la lista original recibida desde el backend.
          this.experiencias = respuesta.experiencias;

          // Guardamos el número total de experiencias.
          this.totalExperiencias = respuesta.total;

          // Limpiamos cualquier mensaje de error anterior.
          this.mensajeError = '';
        },

        error: (error) => {

          this.mensajeError = 'No se han podido cargar las experiencias.';

          console.error('Error al cargar experiencias:', error);
        }
      });
  }


  // MÉTODO PARA BUSCAR EXPERIENCIAS
  // Se ejecuta cada vez que el usuario escribe en el buscador.
  buscarExperiencias(evento: Event): void {

    const campo = evento.target as HTMLInputElement;

    // Guardamos el texto introducido por el usuario.
    this.terminoBusqueda = campo.value;
  }


  // LISTA DE EXPERIENCIAS FILTRADAS
  // Este getter calcula qué experiencias deben mostrarse.
  get experienciasFiltradas(): Experiencia[] {

    // Normalizamos el texto de búsqueda.
    const busqueda = this.terminoBusqueda
      .trim()
      .toLocaleLowerCase();

    // Si el buscador está vacío, mostramos todas las experiencias.
    if (!busqueda) {
      return this.experiencias;
    }

    // Buscamos coincidencias en título, descripción y ubicación.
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


