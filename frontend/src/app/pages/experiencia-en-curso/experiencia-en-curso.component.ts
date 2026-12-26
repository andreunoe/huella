//Importamos componentes de Angular, servicios...
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ExperienciasService, Experiencia } from '../../services/experiencias.service';

@Component({
  selector: 'app-experiencia-en-curso',
  templateUrl: './experiencia-en-curso.component.html',
  styleUrls: ['./experiencia-en-curso.component.scss']
})
export class ExperienciaEnCursoComponent implements OnInit, OnDestroy {

  experienciaId: number | null = null; //Id de una experiencia.

  //Datos de una experiencia
  experiencia: Experiencia | null = null;
  titulo = 'Mi experiencia en curso';

  //Contador de tiempo
  segundosTranscurridos = 0;
  tiempoFormateado = '00:00:00';

  //Estados de la interfaz para mejorar UX
  cargando = true;
  procesando = false;
  mensajeError = '';
  mensajeExito = '';

  // Dificultad seleccionada para esta realización
  dificultadSeleccionada = '';
  mostrarSelectorDificultad = false;

  //Añadimos notas durante la experiencia
  contenidoNota = '';
  guardandoNota = false;
  mostrarFormularioNota = false;
  notas: any[] = [];

  // Control del seguimiento GPS
  seguimientoGPSActivo = false;
  cargandoGPS = false;
  mensajeGPS = '';
  puntosGPS: any[] = [];
  // Identificador del seguimiento activo del navegador
  watchIdGPS: number | null = null;
  // Última posición registrada
  ultimaLatitud: number | null = null;
  ultimaLongitud: number | null = null;
  // Filtros para evitar guardar demasiadas posiciones GPS
  private intervaloMinimoGPS = 5000; // 5 segundos
  private distanciaMinimaGPS = 10; // 10 metros
  private ultimoRegistroGPS = 0; // Momento del último registro

  //Gestionamos de fotografías durante la experiencia
  archivosSeleccionados: File[] = [];
  subiendoFotos = false;
  mensajeFotos = '';

  //Controlamos si se muestra el formulario para añadir fotografías
  mostrarFormularioFotos = false;

  //Controlamos el contador
  private intervalo: ReturnType<typeof setInterval> | null = null;

  //Creamos el constructor
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {

    const id = Number(this.route.snapshot.paramMap.get('id')); //Recuperamos el id

    if (!Number.isInteger(id) || id <= 0) {
      this.router.navigate(['/']);
      return;
    }

    this.experienciaId = id;
    this.cargarExperiencia(id); //Cargamos los datos de la experiencia
  }

  /*//Creamos el método para consultar la experiencia en el back
  private cargarExperiencia(id: number): void {
    this.cargando = true;
    this.mensajeError = '';
    this.notas = [];
    this.experienciasService.obtenerExperienciaPorId(id).subscribe({

      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.titulo = this.experiencia.titulo;
        this.cargando = false;
        //Actualizamos el contador según el estado actual
        this.actualizarTiempo();
        this.gestionarContador();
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
        this.cargando = false;
        this.mensajeError = 'No se ha podido cargar la experiencia.';

        if (error.status === 401 || error.status === 403) {
          this.mensajeError = 'No tienes permiso para consultar esta experiencia.';
        }

        if (error.status === 404) {
          this.mensajeError = 'No se ha encontrado esta experiencia.';
        }
      }

    });
  }*/
 // Creamos el método para consultar la experiencia en el backend
  private cargarExperiencia(id: number): void {

    this.cargando = true;
    this.mensajeError = '';
    this.notas = [];
    this.puntosGPS = [];

    this.experienciasService.obtenerExperienciaPorId(id).subscribe({

      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.titulo = this.experiencia.titulo;
        this.cargando = false;
        // Actualizamos el contador según el estado actual
        this.actualizarTiempo();
        this.gestionarContador();
        // Recuperamos las notas guardadas de esta experiencia
        this.experienciasService.obtenerNotas(id).subscribe({

          next: (respuestaNotas) => {
            this.notas = respuestaNotas.notas;
          },

          error: (error) => {
            console.error('Error al recuperar las notas:', error);
            this.notas = [];
          }
        });

        // Recuperamos las posiciones GPS guardadas de esta experiencia
        this.experienciasService.obtenerPosicionesGPS(id).subscribe({

          next: (respuestaGPS) => {
            this.puntosGPS = respuestaGPS.puntos;

            // Recuperamos las coordenadas del último punto registrado
            if (this.puntosGPS.length > 0) {
              const ultimoPunto = this.puntosGPS[this.puntosGPS.length - 1];
              this.ultimaLatitud = Number(ultimoPunto.latitud);
              this.ultimaLongitud = Number(ultimoPunto.longitud);
            }
          },

          error: (error) => {
            console.error('Error al recuperar las posiciones GPS:', error);
            this.puntosGPS = [];
          }
        });
      },

      error: (error) => {
        console.error('Error al cargar la experiencia:', error);
        this.cargando = false;
        this.mensajeError = 'No se ha podido cargar la experiencia.';

        if (error.status === 401 || error.status === 403) {
          this.mensajeError = 'No tienes permiso para consultar esta experiencia.';
        }

        if (error.status === 404) {
          this.mensajeError = 'No se ha encontrado esta experiencia.';
        }
      }
    });
  }

  //Iniciamos el intervalo si una experiencia está en curso
  private gestionarContador(): void {

    this.detenerContador(); //Evitamos crear varios intervalos a la vez

    if (this.experiencia?.estado !== 'en_curso') {
      return;
    }

    this.actualizarTiempo(); //Actualizamos tiempos

    this.intervalo = setInterval(() => {
      this.actualizarTiempo();
    }, 1000);
  }

  //Calculamos el tiempo real de la actividad
  private actualizarTiempo(): void {

    if (!this.experiencia) {
      return;
    }

    //Tiempo acumulado en sesiones anteriores que hayamos pausado
    const tiempoAcumulado = Number(
      this.experiencia.tiempo_acumulado_segundos || 0
    );

    this.segundosTranscurridos = tiempoAcumulado;

    //Si está en curso, sumamos el tiempo de la sesión abierta
    if (this.experiencia.estado === 'en_curso') {

      const fechaReferencia =
        this.experiencia.fecha_reanudacion ||
        this.experiencia.fecha_inicio;

      if (fechaReferencia) {

        const fecha = new Date(fechaReferencia);

        if (!isNaN(fecha.getTime())) {

          const segundosSesion = Math.max(
            0,
            Math.floor((Date.now() - fecha.getTime()) / 1000)
          );

          this.segundosTranscurridos += segundosSesion;
        }
      }
    }

    //Convertimos los segundos a horas, minutos y segundos
    const horas = Math.floor(this.segundosTranscurridos / 3600);
    const minutos = Math.floor((this.segundosTranscurridos % 3600) / 60);
    const segundos = this.segundosTranscurridos % 60;

    this.tiempoFormateado = [
      horas.toString().padStart(2, '0'),
      minutos.toString().padStart(2, '0'),
      segundos.toString().padStart(2, '0')
    ].join(':');
  }


  //Creamos función para guardar una nota durante la experiencia
  guardarNota(): void {

    //Comprobamos que tenemos una experiencia y que no se está enviando otra nota
    if (!this.experienciaId || this.guardandoNota) {
      return;
    }

    const contenido = this.contenidoNota.trim(); //Evitamos guardar notas vacías

    if (!contenido) {
      this.mensajeError = 'Escribe una nota antes de guardarla.';
      return;
    }

    //Sólo se pueden añadir notas si una experiencia está en curso
    if (this.experiencia?.estado !== 'en_curso') {
      this.mensajeError = 'La experiencia debe estar en curso para añadir notas.';
      return;
    }

    this.guardandoNota = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    //Enviamos la nota al backend
    this.experienciasService.anadirNota(
      this.experienciaId,
      contenido
    ).subscribe({

      next: (respuesta) => {

        //Añadimos la nota recibida a la lista de notas
        this.notas.unshift(respuesta.nota);

        //Vaciamos el campo de texto
        this.contenidoNota = '';

        this.mensajeExito = respuesta.mensaje;
        this.guardandoNota = false;
      },

      error: (error) => {

        console.error('Error al guardar la nota:', error);

        this.mensajeError =
          error.error?.mensaje || 'No se ha podido guardar la nota.';

        this.guardandoNota = false;
      }
    });
  }


  //Seleccionamos las fotografías desde el dispositivo
  seleccionarFotos(event: Event): void {

    const elemento = event.target as HTMLInputElement;
    if (!elemento.files || elemento.files.length === 0) {
      return;
    }
    const archivos = Array.from(elemento.files);

    //Comprobamos que todos los archivos sean imágenes
    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ];

    for (const archivo of archivos) {
      if (!formatosPermitidos.includes(archivo.type)) {
        this.mensajeFotos = 'Solo se permiten imágenes JPG, PNG, WEBP o GIF.';
        elemento.value = '';
        return;
      }

      //Comprobamos que ninguna imagen supere los 10 MB
      if (archivo.size > 10 * 1024 * 1024) {
        this.mensajeFotos = 'Cada fotografía debe ocupar como máximo 10 MB.';
        elemento.value = '';
        return;
      }
    }
    this.archivosSeleccionados = archivos;
    this.mensajeFotos = '';
  }
  //Subimos las fotografías seleccionadas al backend
  subirFotografias(): void {

    if (!this.experiencia || this.archivosSeleccionados.length === 0) {
      this.mensajeFotos = 'Primero debes seleccionar alguna fotografía.';
      return;
    }

    this.subiendoFotos = true;
    this.mensajeFotos = '';

    this.experienciasService.subirFotos(
      this.experiencia.id,
      this.archivosSeleccionados
    ).subscribe({

      next: () => {
        this.subiendoFotos = false;
        this.archivosSeleccionados = [];
        this.mensajeFotos = 'Las fotografías se han subido correctamente.';
        //Volvemos a cargar la experiencia para recuperar las fotografías
        this.cargarExperiencia(this.experiencia!.id);
      },

      error: (error) => {
        console.error('Error al subir las fotografías:', error);
        this.subiendoFotos = false;
        this.mensajeFotos = 'No se han podido subir las fotografías.';
      }
    });
  }


  /*//Creamos la función para pausar una experiencia
  pausar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.experienciasService.pausarExperiencia(this.experienciaId).subscribe({

      next: (respuesta) => {

        this.experiencia = respuesta.experiencia;
        this.actualizarTiempo();
        this.gestionarContador();
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => { //Mensajes de error
        console.error('Error al pausar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido pausar la experiencia.';
        this.procesando = false;
      }
    });
  }*/
  // Creamos la función para pausar una experiencia
  pausar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.experienciasService.pausarExperiencia(this.experienciaId).subscribe({

      next: (respuesta) => {

        this.experiencia = respuesta.experiencia;
        this.actualizarTiempo();
        this.gestionarContador();
        // Detenemos el seguimiento GPS al pausar la experiencia
        this.detenerSeguimientoGPS();
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => {
        console.error('Error al pausar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido pausar la experiencia.';
        this.procesando = false;
      }
    });
  }

  /*//Creamos la función para reanudar una experiencia 
  reanudar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.experienciasService.reanudarExperiencia(this.experienciaId).subscribe({

      next: (respuesta) => {

        this.experiencia = respuesta.experiencia;

        this.actualizarTiempo();
        this.gestionarContador();
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => { //Mensajes de error
        console.error('Error al reanudar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido reanudar la experiencia.';
        this.procesando = false;
      }
    });
  }*/
 // Creamos la función para reanudar una experiencia
  reanudar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.experienciasService.reanudarExperiencia(this.experienciaId).subscribe({

      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.actualizarTiempo();
        this.gestionarContador();
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => {
        console.error('Error al reanudar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido reanudar la experiencia.';
        this.procesando = false;
      }
    });
  }

  /*// Creamos la función para finalizar una experiencia
  finalizar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    // Creamos un alert para confirmar la finalización de una experiencia
    const confirmar = window.confirm(
      '¿Seguro que quieres finalizar esta experiencia? Esta acción no se puede deshacer.'
    );

    if (!confirmar) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';

    this.experienciasService.finalizarExperiencia(this.experienciaId).subscribe({
      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.actualizarTiempo();
        this.gestionarContador();
        // Detenemos el seguimiento GPS al finalizar la experiencia
        this.detenerSeguimientoGPS();
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => {
        console.error('Error al finalizar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido finalizar la experiencia.';
        this.procesando = false;
      }  
    });
  }*/
  finalizar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    // Comprobar que se ha seleccionado una dificultad
    if (!this.dificultadSeleccionada) {
      this.mensajeError = 'Selecciona la dificultad de la experiencia antes de finalizarla.';
      this.mostrarSelectorDificultad = true;
      return;
    }

    const confirmar = window.confirm(
      '¿Seguro que quieres finalizar esta experiencia? Esta acción no se puede deshacer.'
    );

    if (!confirmar) {
      return;
    }

    this.procesando = true;
    this.mensajeError = '';
    this.mensajeExito = '';
    this.experienciasService.finalizarExperiencia(
      this.experienciaId,
      this.dificultadSeleccionada
    ).subscribe({

      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.actualizarTiempo();
        this.gestionarContador();
        this.detenerSeguimientoGPS();
        this.mensajeExito = respuesta.mensaje;
        this.mostrarSelectorDificultad = false;
        this.procesando = false;
      },

      error: (error) => {
        console.error('Error al finalizar:', error);
        this.mensajeError = error.error?.mensaje || 'No se ha podido finalizar la experiencia.';
        this.procesando = false;
      }
    });
  }

  //Detenemos el intervalo del contador
  private detenerContador(): void {

    if (this.intervalo !== null) {
      clearInterval(this.intervalo);
      this.intervalo = null;
    }
  }

  //Liberamos recursos
  ngOnDestroy(): void {
    this.detenerContador();
    this.detenerSeguimientoGPS(); //Detenemos el seguimiento GPS
  }

  // Iniciar el seguimiento GPS del dispositivo
  iniciarSeguimientoGPS(): void {

    // Comprobar que la experiencia está en curso
    if (this.experiencia?.estado !== 'en_curso') {
      this.mensajeGPS = 'La experiencia debe estar en curso para registrar posiciones GPS.';
      return;
    }

    // Comprobar que el navegador permite geolocalización
    if (!navigator.geolocation) {
      this.mensajeGPS = 'Tu navegador no permite utilizar la geolocalización.';
      return;
    }

    // Evitar iniciar dos seguimientos simultáneos
    if (this.seguimientoGPSActivo || this.watchIdGPS !== null) {
      return;
    }

    this.mensajeGPS = 'Solicitando permiso para acceder a tu ubicación...';
    this.cargandoGPS = true;
    // Evitar guardar posiciones demasiado próximas en el tiempo
    this.ultimoRegistroGPS = 0;
    // Referencia al último punto guardado correctamente
    let ultimaLatitudGuardada: number | null = null;
    let ultimaLongitudGuardada: number | null = null;
    // Controlar si hay una petición de guardado en curso
    let guardandoPosicion = false;

    this.watchIdGPS = navigator.geolocation.watchPosition(

      (posicion) => {
        const latitud = posicion.coords.latitude;
        const longitud = posicion.coords.longitude;
        // Obtener el momento actual
        const ahora = Date.now();

        // Aplicar el filtro de tiempo: mínimo 5 segundos
        if (ahora - this.ultimoRegistroGPS < this.intervaloMinimoGPS) {
          return;
        }

        // Aplicar el filtro de distancia: mínimo 10 metros
        if (
          ultimaLatitudGuardada !== null &&
          ultimaLongitudGuardada !== null
        ) {

          const distancia = this.calcularDistanciaGPS(
            ultimaLatitudGuardada,
            ultimaLongitudGuardada,
            latitud,
            longitud
          );

          if (distancia < this.distanciaMinimaGPS) {
            return;
          }
        }

        // Evitar acumular peticiones simultáneas
        if (guardandoPosicion) {
          return;
        }

        guardandoPosicion = true;

        this.experienciasService.registrarPosicionGPS(
          this.experiencia!.id,
          latitud,
          longitud
        ).subscribe({

          next: (respuesta) => {
            // Añadir el punto a la lista de posiciones recuperadas
            //this.puntosGPS.push(respuesta.punto);
            this.puntosGPS = [...this.puntosGPS, respuesta.punto];
            // Actualizar la referencia del último punto guardado
            ultimaLatitudGuardada = latitud;
            ultimaLongitudGuardada = longitud;
            // Actualizar el momento del último registro
            this.ultimoRegistroGPS = Date.now();
            this.ultimaLatitud = latitud;
            this.ultimaLongitud = longitud;
            this.seguimientoGPSActivo = true;
            this.cargandoGPS = false;
            this.mensajeGPS = 'Tu posición se está registrando correctamente.';

            guardandoPosicion = false;
          },

          error: (error) => {
            console.error('Error al guardar la posición GPS:', error);
            this.cargandoGPS = false;
            this.mensajeGPS = 'No se ha podido guardar tu posición GPS.';

            guardandoPosicion = false;
          }
        });
      },

      (error) => {
        console.error('Error de geolocalización:', error);
        this.cargandoGPS = false;
        this.seguimientoGPSActivo = false;

        switch (error.code) {
          case error.PERMISSION_DENIED:
            this.mensajeGPS = 'Has denegado el permiso de ubicación. Puedes activarlo en los ajustes del navegador.';
            break;

          case error.POSITION_UNAVAILABLE:
            this.mensajeGPS = 'No se ha podido determinar tu ubicación.';
            break;

          case error.TIMEOUT:
            this.mensajeGPS = 'Se ha agotado el tiempo de espera para obtener tu ubicación.';
            break;

          default:
            this.mensajeGPS = 'Ha ocurrido un error al obtener tu ubicación.';
        }

        this.detenerSeguimientoGPS();
      },

      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000
      }
    );
    this.seguimientoGPSActivo = true;
  }
  // Calcular la distancia entre dos coordenadas GPS en metros
  private calcularDistanciaGPS(
    latitud1: number,
    longitud1: number,
    latitud2: number,
    longitud2: number
  ): number {

    const radioTierra = 6371000;
    const radianes = (grados: number) => grados * Math.PI / 180;
    const diferenciaLatitud = radianes(latitud2 - latitud1);
    const diferenciaLongitud = radianes(longitud2 - longitud1);

    const a =
      Math.sin(diferenciaLatitud / 2) ** 2 +
      Math.cos(radianes(latitud1)) *
      Math.cos(radianes(latitud2)) *
      Math.sin(diferenciaLongitud / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return radioTierra * c;
  }
  // Detener el seguimiento GPS del dispositivo
  detenerSeguimientoGPS(): void {

    if (this.watchIdGPS !== null) {
      navigator.geolocation.clearWatch(this.watchIdGPS);
      this.watchIdGPS = null;
    }

    this.seguimientoGPSActivo = false;
    this.cargandoGPS = false;

    if (this.mensajeGPS === 'Tu posición se está registrando correctamente.') {
      this.mensajeGPS = 'El seguimiento GPS se ha detenido.';
    }
  }
}


