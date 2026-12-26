
//Importamos las herramientas necesarias de Angular, servicios e interfaces
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';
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

  experiencia: Experiencia | null = null; //Almacenamos los datos de la experiencia que recibamos del back
  cargando = true; //Variable con la que controlamos si todavía se están cargando los datos
  mensajeError = ''; //Nos permite mostrar un mensaje si ocurre algún error
  seccionActiva = 'sobre'; //Pestaña por defecto
  guardando = false; //Controlamos si se está guardando una experiencia
  mensajeGuardado = ''; //Mensaje para el resultado de la operación
  yaEstaGuardada = false; //Variable con la que controlamos el guardado

  notas: any[] = []; //Notas asociadas a una experiencia

  //Controlamos la acción de planificar
  planificando = false;
  yaEstaPlanificada = false;
  mensajePlanificacion = '';

  //Controlamos el inicio de una experiencia
  iniciando = false;
  mensajeInicio = '';

  //Variables para gestionar las colecciones
  colecciones: Coleccion[] = [];
  mostrarSelectorColeccion = false;
  coleccionSeleccionada: number | null = null;
  cargandoColecciones = false;
  agregandoColeccion = false;
  mensajeColeccion = '';

  fechaPrevista = ''; //Fecha prevista para realizar la experiencia
  fechaMinima = new Date().toLocaleDateString('en-CA'); //Evitamos seleccionar fechas anteriores a hoy

  //Creamos el constructor
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private experienciasService: ExperienciasService,
    private coleccionesService: ColeccionesService
  ) { }

  //Cambiamos la sección visible al pulsar una pestaña
  cambiarSeccion(seccion: string): void {
    this.seccionActiva = seccion;
  }

  //Guardamos la experiencia en la cuenta del usuario correspondiente
  guardarExperiencia(): void {
    //Evitamos realizar una operación si ya está en curso
    if (this.guardando || this.yaEstaGuardada || !this.experiencia) {
      return;
    }
    
    const token = localStorage.getItem('huella_token'); //Comprobamos que el usuario ha iniciado sesión

    if (!token) { //En caso de que no haya iniciado sesión, mostramos mensaje
      this.mensajeGuardado = 'Inicia sesión para guardar esta experiencia.';
      return;
    }

    this.guardando = true;
    this.mensajeGuardado = '';
    //Enviamos la petición al servicio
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

  //Creamos el método para planificar la experiencia
  planificarExperiencia(): void {

    if (!this.fechaPrevista) {
      this.mensajePlanificacion = 'Selecciona una fecha para planificar esta experiencia.';
      return;
    }

    //Evitamos realizar la operación si ya está en curso
    if (this.planificando || this.yaEstaPlanificada || !this.experiencia) {
      return;
    }

    //Comprobamos que el usuario ha iniciado sesión, y, si no, mostramos mensaje
    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajePlanificacion = 'Inicia sesión para planificar esta experiencia.';
      return;
    }

    this.planificando = true;
    this.mensajePlanificacion = '';

    //Enviar la petición al servicio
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

  /*
  //Creamos el método para iniciar una experiencia 
  iniciarExperiencia(): void {

    //Comprobamos que hay una experiencia cargada
    if (!this.experiencia || this.iniciando) {
      return;
    }

    //Comprobamos que el usuario ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajeInicio = 'Inicia sesión para comenzar esta experiencia.';
      return;
    }

    //Evitamos iniciar una experiencia que ya esté en curso o realizada
    if (
      this.experiencia.estado === 'en_curso' ||
      this.experiencia.estado === 'realizada'
    ) {
      this.mensajeInicio = 'Esta experiencia ya no se puede iniciar.';
      return;
    }

    this.iniciando = true;
    this.mensajeInicio = '';

    //Solicitamos al backend que inicie la experiencia
    this.experienciasService.iniciarExperiencia(this.experiencia.id)
      .subscribe({
        next: (respuesta) => {
          this.iniciando = false;

          //Actualizamos los datos de la experiencia
          this.experiencia = respuesta.experiencia;
          this.mensajeInicio = '¡Experiencia iniciada correctamente!';
        },
        error: (error) => {
          this.iniciando = false;
          console.error('Error al iniciar la experiencia:', error);

          if (error.status === 401 || error.status === 403) {
            this.mensajeInicio = 'No tienes permiso para iniciar esta experiencia.';
          } else if (error.status === 409) {
            this.mensajeInicio = 'Esta experiencia ya está en curso.';
          } else {
            this.mensajeInicio = 'No se ha podido iniciar la experiencia.';
          }
        }
      });
  }
  */
  // Iniciamos o retomamos una experiencia
  iniciarExperiencia(): void {

    if (!this.experiencia || this.iniciando) {
      return;
    }

    // Comprobamos que el usuario ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    if (!token) {
      this.mensajeInicio = 'Inicia sesión para comenzar esta experiencia.';
      return;
    }

    // Si está en curso o pausada, accedemos directamente
    if (
      this.experiencia.estado === 'en_curso' ||
      this.experiencia.estado === 'pausada'
    ) {
      this.router.navigate([
        '/experiencia-en-curso',
        this.experiencia.id
      ]);
      return;
    }

    /*// No permitimos iniciar una experiencia ya realizada
    if (this.experiencia.estado === 'realizada') {
      this.mensajeInicio = 'Esta experiencia ya está realizada.';
      return;
    }*/

    this.iniciando = true;
    this.mensajeInicio = '';
    // Iniciamos la experiencia en el backend
    this.experienciasService.iniciarExperiencia(this.experiencia.id)
      .subscribe({
        next: (respuesta) => {
          this.iniciando = false;
          this.experiencia = respuesta.experiencia;
          this.router.navigate([
            '/experiencia-en-curso',
            this.experiencia.id
          ]);
        },
        error: (error) => {
          this.iniciando = false;
          console.error('Error al iniciar la experiencia:', error);

          if (error.status === 401 || error.status === 403) {
            this.mensajeInicio = 'No tienes permiso para iniciar esta experiencia.';
          } else if (error.status === 409) {
            this.mensajeInicio = 'Esta experiencia ya está en curso.';
          } else {
            this.mensajeInicio = 'No se ha podido iniciar la experiencia.';
          }
        }
      });
  }

  //Abrimos el selector para cargar las colecciones del usuario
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

  //Cerramos el selector de colecciones
  cerrarSelectorColeccion(): void {
    this.mostrarSelectorColeccion = false;
    this.mensajeColeccion = '';
    this.coleccionSeleccionada = null;
  }

  //Creamos el método para añadir la experiencia actual a la colección seleccionada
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

  //Se ejecuta automáticamente cuando se carga el componente
  ngOnInit(): void {
    this.cargarExperiencia();
  }

  //Obtenemos el id de una experiencia desde su URL y solicitamos sus datos al servicio
  cargarExperiencia(): void {

    const id = Number(this.route.snapshot.paramMap.get('id'));

    //Comprobamos que el id es válido.
    if (!Number.isInteger(id) || id <= 0) {
      this.mensajeError = 'El identificador de la experiencia no es válido.';
      this.cargando = false;
      return;
    }

    //Solicitamos al back la experiencia correspondiente
    this.experienciasService.obtenerExperienciaPorId(id)
      .subscribe({

        /*next: (respuesta) => {
          this.experiencia = respuesta.experiencia;
          this.yaEstaGuardada = respuesta.experiencia.guardada === true;
          this.cargando = false;
        },*/
        next: (respuesta) => {
          this.experiencia = respuesta.experiencia;
          this.yaEstaGuardada = respuesta.experiencia.guardada === true;
          this.yaEstaPlanificada = respuesta.experiencia.planificada === true;
          this.cargando = false;
          //Recuperamos las notas guardadas de esta experiencia
          this.experienciasService.obtenerNotas(id).subscribe({

          next: (respuestaNotas) => {
            this.notas = respuestaNotas.notas;
          },

          error: (error) => {
            console.error('Error al recuperar las notas:', error);
            this.notas = [];
          }

      });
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


