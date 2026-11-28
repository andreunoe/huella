
import { Component, OnInit } from '@angular/core';
import { ExperienciasService, Experiencia } from '../../services/experiencias.service';

@Component({
  selector: 'app-guardadas',
  templateUrl: './guardadas.component.html',
  styleUrls: ['./guardadas.component.scss']
})
export class GuardadasComponent implements OnInit {

  // Lista de experiencias guardadas por el usuario
  experiencias: Experiencia[] = [];

  // Control de carga y mensajes
  cargando: boolean = true;
  mensajeError: string = '';
  textoBusqueda: string = '';

  // Dirección del backend para mostrar las fotografías
  private readonly urlBackend = 'http://localhost:3000';

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {
    this.cargarExperienciasGuardadas();
  }

  // Obtener las experiencias guardadas desde el backend
  cargarExperienciasGuardadas(): void {
    this.cargando = true;
    this.mensajeError = '';

    this.experienciasService.obtenerExperienciasGuardadas().subscribe({
      next: (respuesta) => {
        this.experiencias = respuesta.experiencias;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al cargar experiencias guardadas:', error);

        this.mensajeError =
          error.error?.mensaje ||
          'No se han podido cargar tus experiencias guardadas.';

        this.cargando = false;
      }
    });
  }
  // Quitar una experiencia de la lista de guardadas
  quitarDeGuardadas(experienciaId: number): void {
    const confirmar = confirm(
      '¿Estás seguro de que quieres quitar esta experiencia de tus guardadas?'
    );

    if (!confirmar) {
      return;
    }

    this.experienciasService.quitarExperienciaGuardada(experienciaId).subscribe({
      next: () => {
        // Eliminar la tarjeta de la lista sin recargar la página
        this.experiencias = this.experiencias.filter(
          experiencia => experiencia.id !== experienciaId
        );
      },
      error: (error) => {
        console.error('Error al quitar experiencia:', error);

        alert(
          error.error?.mensaje ||
          'No se ha podido quitar la experiencia de tus guardadas.'
        );
      }
    });
  }

  // Construir la dirección completa de una fotografía
  obtenerUrlFoto(url: string): string {
    return `${this.urlBackend}${url}`;
  }

  // Obtener la fotografía de portada de una experiencia
  obtenerFotoPortada(experiencia: Experiencia): string | null {
    if (!experiencia.fotos || experiencia.fotos.length === 0) {
      return null;
    }

    const portada = experiencia.fotos.find(foto => foto.es_portada);

    return this.obtenerUrlFoto(
      portada ? portada.url : experiencia.fotos[0].url
    );
  }

  // Filtrar experiencias por título, ubicación o categoría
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
}

