//Importamos componentes y servicios
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ExperienciasService } from '../../services/experiencias.service';

@Component({
  selector: 'app-nueva-experiencia',
  templateUrl: './nueva-experiencia.component.html',
  styleUrls: ['./nueva-experiencia.component.scss']
})
export class NuevaExperienciaComponent {

  //Datos del formulario
  titulo: string = '';
  descripcion: string = '';
  ubicacion: string = '';
  categoria: string = '';
  visibilidad: string = 'privada';

  //Vector de fotografías seleccionadas
  imagenes: File[] = [];

  //Mensajes de estado de envío
  cargando: boolean = false;
  mensaje: string = '';
  error: string = '';

  constructor(
    private experienciasService: ExperienciasService,
    private router: Router
  ) {}

  //Guardamos la experiencia y, después, subir sus fotos
  crearExperiencia(): void {

    this.mensaje = '';
    this.error = '';

    if (!this.titulo.trim()) {
      this.error = 'El título es obligatorio.';
      return;
    }

    this.cargando = true;

    this.experienciasService.crearExperiencia({
      titulo: this.titulo,
      descripcion: this.descripcion,
      ubicacion: this.ubicacion,
      categoria: this.categoria,
      visibilidad: this.visibilidad,
      estado: 'guardada'
    }).subscribe({

      next: (respuesta) => {
        //Obtenemos el ID de la experiencia recién creada
        const experienciaId = respuesta.experiencia?.id ?? respuesta.id;

        //Si no hay fotos, finalizamos el proceso
        if (this.imagenes.length === 0) {
          this.mensaje = respuesta.mensaje;
          this.limpiarFormulario();
          this.cargando = false;
          this.router.navigate(['/mis-experiencias']);
          return;
        }

        //Subimos las fotografías asociadas a la experiencia
        if (!experienciaId) {
          this.error = 'La experiencia se ha creado, pero no se ha podido identificar para subir las fotografías.';
          this.cargando = false;
          return;
        }

        this.experienciasService.subirFotos(
          experienciaId,
          this.imagenes
        ).subscribe({

          next: () => {
            this.mensaje = 'Experiencia creada y fotografías subidas correctamente.';
            this.limpiarFormulario();
            this.cargando = false;
            this.router.navigate(['/mis-experiencias']);
          },

          error: () => {
            this.error = 'La experiencia se ha creado, pero ha ocurrido un error al subir las fotografías.';
            this.cargando = false;
          }

        });
      },

      error: (err) => {
        this.error = err.error?.mensaje ||
          'No se ha podido crear la experiencia.';

        this.cargando = false;
      }

    });
  }

  //Creamos la función para guardar todas las fotos seleccionadas
  seleccionarFotos(event: Event): void {
    const elemento = event.target as HTMLInputElement;

    if (elemento.files) {
      this.imagenes = Array.from(elemento.files);
    } else {
      this.imagenes = [];
    }
  }

  //Limpiamos los datos
  private limpiarFormulario(): void {
    this.titulo = '';
    this.descripcion = '';
    this.ubicacion = '';
    this.categoria = '';
    this.visibilidad = 'privada';
    this.imagenes = [];
  }
}

