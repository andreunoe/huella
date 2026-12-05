//Importamos componentes y servicios
import { Component, OnInit } from '@angular/core';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

@Component({
  selector: 'app-mis-experiencias',
  templateUrl: './mis-experiencias.component.html',
  styleUrls: ['./mis-experiencias.component.scss']
})
export class MisExperienciasComponent implements OnInit {

  experiencias: Experiencia[] = []; //Vector de experiencias del usuario
  //Controlamos el estado
  cargando: boolean = true;
  mensajeError: string = '';

  private readonly urlBackend = 'http://localhost:3000'; //Inidicamos de dónde obtener las imágenes

  textoBusqueda: string = '';

  //Controlamos de la experiencia que estamos editando
  experienciaEditandoId: number | null = null;

  //Datos del formulario de edición
  titulo: string = '';
  descripcion: string = '';
  ubicacion: string = '';
  categoria: string = '';
  visibilidad: string = 'privada';

  //Mensajes y estado del formulario
  guardandoCambios: boolean = false;
  mensajeEdicion: string = '';
  errorEdicion: string = '';

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {
    this.cargarMisExperiencias();
  }

  //Consultamos las experiencias del usuario que ha iniciado la sesión
  cargarMisExperiencias(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.experienciasService.obtenerMisExperiencias().subscribe({
      next: (respuesta) => {
        this.experiencias = respuesta.experiencias;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al cargar mis experiencias:', error);

        this.mensajeError =
          error.error?.mensaje ||
          'No se han podido cargar tus experiencias.';

        this.cargando = false;
      }
    });
  }

  //Filtramos las experiencias por título, ubicación o categoría
  get experienciasFiltradas(): Experiencia[] {
    const busqueda = this.textoBusqueda.trim().toLowerCase();

    if (!busqueda) {
      return this.experiencias;
    }

    return this.experiencias.filter(experiencia =>
      experiencia.titulo.toLowerCase().includes(busqueda) ||
      (experiencia.ubicacion || '').toLowerCase().includes(busqueda) ||
      (experiencia.categoria || '').toLowerCase().includes(busqueda)
    );
  }

  //Creamos la función para abrir el formulario y cargar los datos actuales
  editarExperiencia(experiencia: Experiencia): void {
    this.experienciaEditandoId = experiencia.id;

    this.titulo = experiencia.titulo;
    this.descripcion = experiencia.descripcion || '';
    this.ubicacion = experiencia.ubicacion || '';
    this.categoria = experiencia.categoria || '';
    this.visibilidad = experiencia.visibilidad || 'privada';

    this.mensajeEdicion = '';
    this.errorEdicion = '';
  }

  //Creamos la función para cancelar la edición
  cancelarEdicion(): void {
    this.experienciaEditandoId = null;

    this.titulo = '';
    this.descripcion = '';
    this.ubicacion = '';
    this.categoria = '';
    this.visibilidad = 'privada';

    this.mensajeEdicion = '';
    this.errorEdicion = '';
  }

  //Creamos función para enviar los cambios al backend
  guardarCambios(): void {
    if (this.experienciaEditandoId === null) {
      return;
    }

    if (!this.titulo.trim()) {
      this.errorEdicion = 'El título es obligatorio.';
      return;
    }

    this.guardandoCambios = true;
    this.errorEdicion = '';
    this.mensajeEdicion = '';

    const experienciaActual = this.experiencias.find(
      experiencia => experiencia.id === this.experienciaEditandoId
    );

    this.experienciasService.actualizarExperiencia(
      this.experienciaEditandoId,
      {
        titulo: this.titulo.trim(),
        descripcion: this.descripcion,
        ubicacion: this.ubicacion,
        categoria: this.categoria,
        visibilidad: this.visibilidad,
        estado: experienciaActual?.estado || 'guardada',
        fecha_experiencia: experienciaActual?.fecha_experiencia || undefined,
        latitud: experienciaActual?.latitud ?? undefined,
        longitud: experienciaActual?.longitud ?? undefined
      }
    ).subscribe({
      next: () => {
        this.guardandoCambios = false;
        this.mensajeEdicion = 'Experiencia actualizada correctamente.';

        this.cargarMisExperiencias();
        this.cancelarEdicion();
      },
      error: (error) => {
        console.error('Error al actualizar la experiencia:', error);

        this.errorEdicion =
          error.error?.mensaje ||
          'No se ha podido actualizar la experiencia.';

        this.guardandoCambios = false;
      }
    });
  }

  //Creamos el método para eliminar una experiencia 
  eliminarExperiencia(experiencia: Experiencia): void {
    //Establecemos un alert con una confirmación para eliminar la experiencia
    const confirmar = window.confirm(
      `¿Estás seguro de que quieres eliminar la experiencia "${experiencia.titulo}"?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmar) {
      return;
    }

    this.experienciasService.eliminarExperiencia(experiencia.id).subscribe({
      next: () => {
        //Quitamos la experiencia de la lista sin tener que recargar la página
        this.experiencias = this.experiencias.filter(
          elemento => elemento.id !== experiencia.id
        );
      },
      error: (error) => {
        console.error('Error al eliminar la experiencia:', error);

        window.alert(
          error.error?.mensaje ||
          'No se ha podido eliminar la experiencia.'
        );
      }
    });
  }

  //Construimos la URL completa de una imagen
  obtenerUrlFoto(url: string): string {
    return `${this.urlBackend}${url}`;
  }

  //Obtenemos la foto marcada como portada
  obtenerFotoPortada(experiencia: Experiencia): string | null {
    if (!experiencia.fotos || experiencia.fotos.length === 0) {
      return null;
    }

    const portada = experiencia.fotos.find(foto => foto.es_portada);

    return this.obtenerUrlFoto(
      portada ? portada.url : experiencia.fotos[0].url
    );
  }
}

