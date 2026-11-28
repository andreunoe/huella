
/*import { Component } from '@angular/core';
import { ExperienciasService } from '../../services/experiencias.service';

@Component({
  selector: 'app-nueva-experiencia',
  templateUrl: './nueva-experiencia.component.html',
  styleUrls: ['./nueva-experiencia.component.scss']
})
export class NuevaExperienciaComponent {

  // Datos del formulario
  titulo: string = '';
  descripcion: string = '';
  ubicacion: string = '';
  categoria: string = '';
  visibilidad: string = 'privada';

  // Imagen seleccionada
  imagen: File | null = null;

  // Estado de envío
  cargando: boolean = false;
  mensaje: string = '';
  error: string = '';

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  // Preparar el envío del formulario
  crearExperiencia(): void {

    this.mensaje = '';
    this.error = '';

    // Comprobar que el título está informado
    if (!this.titulo.trim()) {
      this.error = 'El título es obligatorio.';
      return;
    }

    // Evitar envíos duplicados
    this.cargando = true;

    // Enviar los datos al backend
    this.experienciasService.crearExperiencia({
      titulo: this.titulo,
      descripcion: this.descripcion,
      ubicacion: this.ubicacion,
      categoria: this.categoria,
      visibilidad: this.visibilidad,
      estado: 'guardada'
    }).subscribe({

      next: (respuesta) => {
        this.mensaje = respuesta.mensaje;

        // Limpiar el formulario
        this.titulo = '';
        this.descripcion = '';
        this.ubicacion = '';

        this.cargando = false;
      },

      error: (err) => {
        this.error = err.error?.mensaje ||
          'No se ha podido crear la experiencia.';

        this.cargando = false;
      }

    });
  }

  // Obtener la imagen seleccionada por el usuario
  seleccionarImagen(event: Event): void {
    const elemento = event.target as HTMLInputElement;

    if (elemento.files && elemento.files.length > 0) {
      this.imagen = elemento.files[0];
    } else {
      this.imagen = null;
    }
  }
}*/


import { Component } from '@angular/core';
import { ExperienciasService } from '../../services/experiencias.service';

@Component({
  selector: 'app-nueva-experiencia',
  templateUrl: './nueva-experiencia.component.html',
  styleUrls: ['./nueva-experiencia.component.scss']
})
export class NuevaExperienciaComponent {

  // Datos del formulario
  titulo: string = '';
  descripcion: string = '';
  ubicacion: string = '';
  categoria: string = '';
  visibilidad: string = 'privada';

  // Fotografías seleccionadas
  imagenes: File[] = [];

  // Estado de envío
  cargando: boolean = false;
  mensaje: string = '';
  error: string = '';

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  // Guardar la experiencia y, después, subir sus fotografías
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

        // Obtener el ID de la experiencia recién creada
        const experienciaId = respuesta.experiencia?.id ?? respuesta.id;

        // Si no hay fotografías, terminar el proceso
        if (this.imagenes.length === 0) {
          this.mensaje = respuesta.mensaje;
          this.limpiarFormulario();
          this.cargando = false;
          return;
        }

        // Subir las fotografías asociadas a la experiencia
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

  // Guardar todas las fotografías seleccionadas
  seleccionarFotos(event: Event): void {
    const elemento = event.target as HTMLInputElement;

    if (elemento.files) {
      this.imagenes = Array.from(elemento.files);
    } else {
      this.imagenes = [];
    }
  }

  // Limpiar los datos después de guardar
  private limpiarFormulario(): void {
    this.titulo = '';
    this.descripcion = '';
    this.ubicacion = '';
    this.categoria = '';
    this.visibilidad = 'privada';
    this.imagenes = [];
  }
}

