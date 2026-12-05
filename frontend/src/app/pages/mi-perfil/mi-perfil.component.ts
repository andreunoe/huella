//Importamos componentes, servicios...
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  UsuariosService,
  Usuario,
  DatosActualizarPerfil
} from '../../services/usuarios.service';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

@Component({
  selector: 'app-mi-perfil',
  templateUrl: './mi-perfil.component.html',
  styleUrls: ['./mi-perfil.component.scss']
})
export class MiPerfilComponent implements OnInit {
  //Datos del usuario
  usuario: Usuario | null = null;
  nombre = '';
  email = '';

  //Creamos e inicializamos los contadores de actividad
  totalRealizadas = 0;
  totalGuardadas = 0;
  totalPlanificadas = 0;

  //Últimas experiencias creadas por el usuario
  ultimasExperiencias: Experiencia[] = [];
  //Creamos controladores de experiencia
  cargando = false;
  cargandoResumen = false;
  guardando = false;
  //Mensajes
  mensajeError = '';
  mensajeErrorResumen = '';
  mensajeExito = '';

  //Creamos el constructor
  constructor(
    private usuariosService: UsuariosService,
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {
    this.cargarPerfil();
    this.cargarResumenActividad();
  }

  //Consultamos los datos del usuario autenticado
  cargarPerfil(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.usuariosService.obtenerPerfil().subscribe({
      next: (respuesta) => {
        this.usuario = respuesta.usuario;
        this.nombre = respuesta.usuario.nombre;
        this.email = respuesta.usuario.email;
        this.cargando = false;
      },
      error: (error) => {
        this.mensajeError =
          error.error?.mensaje || 'No se ha podido cargar el perfil.';
        this.cargando = false;
      }
    });
  }

//Creamos la función para cargar los contadores y las últimas experiencias
cargarResumenActividad() {
  forkJoin({
    propias: this.experienciasService.obtenerMisExperiencias(),
    guardadas: this.experienciasService.obtenerExperienciasGuardadas(),
    planificadas: this.experienciasService.obtenerExperienciasPlanificadas()
  }).subscribe({
    next: (respuesta: any) => {

      //Comprobamos el funcionamiento de los contadores de las fichas
      console.log('Mis experiencias:', respuesta.propias);
      console.log('Experiencias guardadas:', respuesta.guardadas);
      console.log('Experiencias planificadas:', respuesta.planificadas);

      const experiencias = respuesta.propias.experiencias || [];
      console.log('Estados recibidos:', experiencias.map((e: Experiencia) => ({
        titulo: e.titulo,
        estado: e.estado
      })));
      console.log('Total realizadas calculado:', this.totalRealizadas);

      this.totalRealizadas = experiencias.filter(
        (e: Experiencia) => e.estado === 'realizada'
      ).length;

      this.totalGuardadas = respuesta.guardadas.experiencias.length;
      this.totalPlanificadas = respuesta.planificadas.experiencias.length;

      this.ultimasExperiencias = [...experiencias]
        .sort((a: Experiencia, b: Experiencia) =>
          new Date(b.fecha_creacion).getTime() -
          new Date(a.fecha_creacion).getTime()
        )
        .slice(0, 3);

      this.cargandoResumen = false;
    },
    error: (error) => {
      console.error('Error al cargar el resumen:', error);
      this.mensajeErrorResumen = 'No se ha podido cargar el resumen de actividad.';
      this.cargandoResumen = false;
    }
  });
}

  //Creamos la función para guardar los cambios del perfil
  guardarCambios(): void {
    this.mensajeError = '';
    this.mensajeExito = '';

    const datos: DatosActualizarPerfil = {
      nombre: this.nombre.trim(),
      email: this.email.trim()
    };

    if (!datos.nombre || !datos.email) {
      this.mensajeError = 'El nombre y el correo electrónico son obligatorios.';
      return;
    }

    if (this.guardando) {
      return;
    }

    this.guardando = true;

    this.usuariosService.actualizarPerfil(datos).subscribe({
      next: (respuesta) => {
        this.usuario = respuesta.usuario;
        this.nombre = respuesta.usuario.nombre;
        this.email = respuesta.usuario.email;

        //Actualizamos los datos guardados en el navegador
        localStorage.setItem(
          'huella_usuario',
          JSON.stringify(respuesta.usuario)
        );

        this.mensajeExito = respuesta.mensaje;
        this.guardando = false;
      },
      error: (error) => { //Mensajes de error
        if (error.status === 409) {
          this.mensajeError = 'Este correo electrónico ya está registrado.';
        } else {
          this.mensajeError =
            error.error?.mensaje || 'No se han podido guardar los cambios.';
        }

        this.guardando = false;
      }
    });
  }
}
