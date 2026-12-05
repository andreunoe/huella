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

  //Creamos el método para consultar la experiencia en el back
  private cargarExperiencia(id: number): void {

    this.cargando = true;
    this.mensajeError = '';
    this.experienciasService.obtenerExperienciaPorId(id).subscribe({

      next: (respuesta) => {
        this.experiencia = respuesta.experiencia;
        this.titulo = this.experiencia.titulo;
        this.cargando = false;
        //Actualizamos el contador según el estado actual
        this.actualizarTiempo();
        this.gestionarContador();
      },

      //Creamos la estructura de mensajes de error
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

  //Creamos la función para pausar una experiencia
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
  }

  //Creamos la función para reanudar una experiencia 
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
  }

  //Creamos la función para finalizar una experiencia
  finalizar(): void {

    if (!this.experienciaId || this.procesando) {
      return;
    }

    //Creamos un alert para confirmar la finalización de una experiencia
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
        this.mensajeExito = respuesta.mensaje;
        this.procesando = false;
      },

      error: (error) => { //Mensajes de error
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
  }
}


