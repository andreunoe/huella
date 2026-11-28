
import { Component, OnInit } from '@angular/core';
import { ColeccionesService, Coleccion } from '../../services/colecciones.service';

@Component({
  selector: 'app-mis-colecciones',
  templateUrl: './mis-colecciones.component.html',
  styleUrls: ['./mis-colecciones.component.scss']
})
export class MisColeccionesComponent implements OnInit {

  // Colecciones del usuario
  colecciones: Coleccion[] = [];

  // Estados de carga y error
  cargando: boolean = false;
  error: string = '';

  // Datos y estado del formulario
  mostrarFormulario: boolean = false;
  nuevoNombre: string = '';
  nuevaDescripcion: string = '';
  guardando: boolean = false;
  errorFormulario: string = '';

  constructor(private coleccionesService: ColeccionesService) {}

  ngOnInit(): void {
    this.cargarColecciones();
  }

  // Obtener las colecciones del usuario
  cargarColecciones(): void {
    this.cargando = true;
    this.error = '';

    this.coleccionesService.obtenerColecciones().subscribe({
      next: (respuesta) => {
        this.colecciones = respuesta.colecciones;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al cargar las colecciones:', error);
        this.error = 'No se han podido cargar tus colecciones.';
        this.cargando = false;
      }
    });
  }

  // Crear una nueva colección
  crearColeccion(): void {

    // Comprobar que el nombre no esté vacío
    const nombre = this.nuevoNombre.trim();

    if (!nombre) {
      this.errorFormulario = 'Introduce un nombre para la colección.';
      return;
    }

    this.guardando = true;
    this.errorFormulario = '';

    this.coleccionesService.crearColeccion({
      nombre: nombre,
      descripcion: this.nuevaDescripcion.trim()
    }).subscribe({
      next: (respuesta) => {

        // Limpiar el formulario
        this.nuevoNombre = '';
        this.nuevaDescripcion = '';
        this.mostrarFormulario = false;
        this.guardando = false;

        // Actualizar la lista de colecciones
        this.cargarColecciones();
      },
      error: (error) => {
        console.error('Error al crear la colección:', error);

        if (error.status === 409) {
          this.errorFormulario = 'Ya tienes una colección con ese nombre.';
        } else {
          this.errorFormulario = 'No se ha podido crear la colección. Inténtalo de nuevo.';
        }

        this.guardando = false;
      }
    });
  }
}
