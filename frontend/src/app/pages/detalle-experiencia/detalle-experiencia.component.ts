
// Importamos las herramientas necesarias de Angular.
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

// Importamos el servicio y la interfaz de experiencia.
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

// Importamos el servicio de colecciones
import {
  ColeccionesService,
  Coleccion
} from '../../services/colecciones.service';

@Component({
  selector: 'app-detalle-experiencia',
  templateUrl: './detalle-experiencia.component.html',
  styleUrls: ['./detalle-experiencia.component.scss']
})
export class DetalleExperienciaComponent implements OnInit {

  // Almacenará los datos de la experiencia que recibamos del backend.
  experiencia: Experiencia | null = null;

  // Controla si todavía se están cargando los datos.
  cargando = true;

  // Permite mostrar un mensaje si ocurre algún error.
  mensajeError = '';

  // Pestaña seleccionada por defecto.
  seccionActiva = 'sobre';

  // Controla si se está guardando una experiencia.
  guardando = false;

  // Mensaje que informa del resultado de la operación.
  mensajeGuardado = '';

  yaEstaGuardada = false;

  // Control de la acción de planificar
  planificando = false;
  yaEstaPlanificada = false;
  mensajePlanificacion = '';

  // Gestión de colecciones.
  colecciones: Coleccion[] = [];
  mostrarSelectorColeccion = false;
  coleccionSeleccionada: number | null = null;
  cargandoColecciones = false;
  agregandoColeccion = false;
  mensajeColeccion = '';

  // Fecha prevista para realizar la experiencia.
  fechaPrevista = '';
  // Evita seleccionar fechas anteriores al día actual.
  fechaMinima = new Date().toLocaleDateString('en-CA');

  constructor(
    private route: ActivatedRoute,
    private experienciasService: ExperienciasService,
    private coleccionesService: ColeccionesService
  ) { }

  // Cambiar la sección visible al pulsar una pestaña.
  cambiarSeccion(seccion: string): void {
    this.seccionActiva = seccion;
  }

  // Guardar la experiencia en la cuenta del usuario.
  guardarExperiencia(): void {
    // Evitar realizar la operación si ya está en curso.
    if (this.guardando || this.yaEstaGuardada || !this.experiencia) {
      return;
    }
    // Comprobar que el usuario ha iniciado sesión.
    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajeGuardado = 'Inicia sesión para guardar esta experiencia.';
      return;
    }

    this.guardando = true;
    this.mensajeGuardado = '';
    // Enviar la petición al servicio.
    this.experienciasService.guardarExperiencia(this.experiencia.id)
      .subscribe({
        next: () => {
          this.guardando = false;
          this.yaEstaGuardada = true;
          this.mensajeGuardado = 'Experiencia guardada correctamente.';
        },
        error: (error) => {
          this.guardando = false;

          if (error.status === 409) {
            this.yaEstaGuardada = true;
            this.mensajeGuardado = 'Ya tienes esta experiencia guardada.';
          } else if (error.status === 400) {
            this.mensajeGuardado = 'No puedes guardar tu propia experiencia.';
          } else {
            this.mensajeGuardado = 'No se ha podido guardar la experiencia.';
          }
        }
      });
  }

  // Planificar la experiencia en la cuenta del usuario.
  planificarExperiencia(): void {

    if (!this.fechaPrevista) {
      this.mensajePlanificacion = 'Selecciona una fecha para planificar esta experiencia.';
      return;
    }

    // Evitar realizar la operación si ya está en curso.
    if (this.planificando || this.yaEstaPlanificada || !this.experiencia) {
      return;
    }

    // Comprobar que el usuario ha iniciado sesión.
    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajePlanificacion = 'Inicia sesión para planificar esta experiencia.';
      return;
    }

    this.planificando = true;
    this.mensajePlanificacion = '';

    // Enviar la petición al servicio.
    this.experienciasService.planificarExperiencia(this.experiencia.id, this.fechaPrevista)
      .subscribe({
        next: () => {
          this.planificando = false;
          this.yaEstaPlanificada = true;
          this.mensajePlanificacion = 'Experiencia planificada correctamente.';
        },
        error: (error) => {
          this.planificando = false;

          if (error.status === 409) {
            this.yaEstaPlanificada = true;
            this.mensajePlanificacion = 'Ya tienes esta experiencia planificada.';
          } else if (error.status === 404) {
            this.mensajePlanificacion = 'La experiencia no está disponible para planificar.';
          } else {
            this.mensajePlanificacion = 'No se ha podido planificar la experiencia.';
          }
        }
      });
  }

    // Abre el selector y carga las colecciones del usuario.
  abrirSelectorColeccion(): void {

    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajeColeccion = 'Inicia sesión para añadir experiencias a tus colecciones.';
      this.mostrarSelectorColeccion = true;
      return;
    }

    this.mensajeColeccion = '';
    this.coleccionSeleccionada = null;
    this.mostrarSelectorColeccion = true;
    this.cargandoColecciones = true;

    this.coleccionesService.obtenerColecciones().subscribe({
      next: (respuesta) => {
        this.colecciones = respuesta.colecciones;
        this.cargandoColecciones = false;

        if (this.colecciones.length === 0) {
          this.mensajeColeccion = 'Todavía no tienes colecciones. Crea una desde Mis colecciones.';
        }
      },
      error: (error) => {
        console.error('Error al cargar las colecciones:', error);
        this.mensajeColeccion = 'No se han podido cargar tus colecciones.';
        this.cargandoColecciones = false;
      }
    });
  }

  // Cierra el selector de colecciones.
  cerrarSelectorColeccion(): void {
    this.mostrarSelectorColeccion = false;
    this.mensajeColeccion = '';
    this.coleccionSeleccionada = null;
  }

  // Añade la experiencia actual a la colección seleccionada.
  agregarAColeccion(): void {

    if (!this.experiencia || !this.coleccionSeleccionada || this.agregandoColeccion) {
      return;
    }

    this.agregandoColeccion = true;
    this.mensajeColeccion = '';

    this.coleccionesService
      .agregarExperiencia(this.coleccionSeleccionada, this.experiencia.id)
      .subscribe({
        next: () => {
          this.agregandoColeccion = false;
          this.mensajeColeccion = 'Experiencia añadida correctamente.';
        },
        error: (error) => {
          console.error('Error al añadir la experiencia:', error);
          this.agregandoColeccion = false;

          if (error.status === 409) {
            this.mensajeColeccion = 'Esta experiencia ya está en esa colección.';
          } else {
            this.mensajeColeccion = 'No se ha podido añadir la experiencia.';
          }
        }
      });
  }

  // Se ejecuta automáticamente cuando se carga el componente.
  ngOnInit(): void {
    this.cargarExperiencia();
  }

  // Obtiene el identificador de la experiencia desde la URL
  // y solicita sus datos al servicio.
  cargarExperiencia(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    // Comprobamos que el identificador sea válido.
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'El identificador de la experiencia no es válido.';
      this.cargando = false;
      return;
    }

    // Solicitamos al backend la experiencia correspondiente.
    this.experienciasService.obtenerExperienciaPorId(id)
      .subscribe({

        next: (respuesta) => {
          this.experiencia = respuesta.experiencia;
          this.yaEstaGuardada = respuesta.experiencia.guardada === true;
          this.cargando = false;
        },

        error: (error) => {
          console.error('Error al cargar la experiencia:', error);

          this.mensajeError =
            'No se ha podido encontrar esta experiencia o no tienes permiso para verla.';

          this.cargando = false;
        }

      });
  }
  
}


