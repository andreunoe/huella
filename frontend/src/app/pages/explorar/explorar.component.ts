
import { Component, OnInit } from '@angular/core';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

@Component({
  selector: 'app-explorar',
  templateUrl: './explorar.component.html',
  styleUrls: ['./explorar.component.scss']
})
export class ExplorarComponent implements OnInit {

  experiencias: Experiencia[] = [];

  mensajeError = '';
  terminoBusqueda = '';

  // Control de los filtros en móvil.
  mostrarFiltros = false;

  // Valores seleccionados en los filtros.
  categoriaSeleccionada = '';
  ubicacionSeleccionada = '';
  fechaSeleccionada = '';

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {
    this.cargarExperiencias();
  }

  // Cargar únicamente las experiencias públicas.
  cargarExperiencias(): void {
    this.experienciasService.obtenerExperienciasPublicas()
      .subscribe({
        /*next: (respuesta) => {
          this.experiencias = respuesta.experiencias;
          this.mensajeError = '';
        },*/
        next: (respuesta) => {
          this.experiencias = respuesta.experiencias;

          console.log('Experiencias recibidas:', respuesta.experiencias);

          const prueba = respuesta.experiencias.find(e => e.id === 4);
          console.log('Experiencia 4:', prueba);
          console.log('Etiqueta experiencia 4:', prueba?.etiqueta);
          console.log('Realizada:', prueba?.realizada);
          console.log('En curso:', prueba?.en_curso);

          this.mensajeError = '';
        },
        error: (error) => {
          this.mensajeError = 'No se han podido cargar las experiencias.';
          console.error('Error al cargar experiencias públicas:', error);
        }
      });
  }

  // Gestionar la búsqueda por título, descripción o ubicación.
  buscarExperiencias(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    this.terminoBusqueda = campo.value;
  }

  // Aplicar los filtros y cerrar el panel en móvil.
  aplicarFiltros(): void {
    this.mostrarFiltros = false;
  }

  // Restablecer todos los filtros.
  limpiarFiltros(): void {
    this.categoriaSeleccionada = '';
    this.ubicacionSeleccionada = '';
    this.fechaSeleccionada = '';
    this.terminoBusqueda = '';
  }

  // Obtener las experiencias que cumplen los criterios seleccionados.
  get experienciasFiltradas(): Experiencia[] {

    const busqueda = this.terminoBusqueda
      .trim()
      .toLocaleLowerCase();

    const ubicacion = this.ubicacionSeleccionada
      .trim()
      .toLocaleLowerCase();

    return this.experiencias.filter((experiencia) => {

      // Filtro de texto.
      const coincideBusqueda =
        !busqueda ||
        (experiencia.titulo || '').toLocaleLowerCase().includes(busqueda) ||
        (experiencia.descripcion || '').toLocaleLowerCase().includes(busqueda) ||
        (experiencia.ubicacion || '').toLocaleLowerCase().includes(busqueda);

      // Filtro de categoría.
      const coincideCategoria =
        !this.categoriaSeleccionada ||
        (experiencia.categoria || '').toLocaleLowerCase() ===
        this.categoriaSeleccionada.toLocaleLowerCase();

      // Filtro de ubicación.
      const coincideUbicacion =
        !ubicacion ||
        (experiencia.ubicacion || '').toLocaleLowerCase().includes(ubicacion);

      // Filtro de fecha de publicación.
      let coincideFecha = true;

      if (this.fechaSeleccionada) {
        const fechaPublicacion = new Date(experiencia.fecha_creacion);
        const dias = Number(this.fechaSeleccionada);

        const fechaLimite = new Date();
        fechaLimite.setDate(fechaLimite.getDate() - dias);

        coincideFecha =
          !isNaN(fechaPublicacion.getTime()) &&
          fechaPublicacion >= fechaLimite;
      }

      return (
        coincideBusqueda &&
        coincideCategoria &&
        coincideUbicacion &&
        coincideFecha
      );
    });
  }
}
