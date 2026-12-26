
import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import * as L from 'leaflet';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

@Component({
  selector: 'app-mapa-experiencias-cercanas',
  templateUrl: './mapa-experiencias-cercanas.component.html',
  styleUrls: ['./mapa-experiencias-cercanas.component.scss']
})
export class MapaExperienciasCercanasComponent
  implements AfterViewInit, OnDestroy {

  private mapa: L.Map | undefined;
  private capaMarcadores: L.LayerGroup | undefined;

  private latitudUsuario: number | null = null;
  private longitudUsuario: number | null = null;

  mensaje = 'Obteniendo tu ubicación...';
  cargando = true;

  constructor(
    private experienciasService: ExperienciasService
  ) {}

  ngAfterViewInit(): void {
    this.inicializarMapa();
    this.obtenerUbicacionUsuario();
  }

  private inicializarMapa(): void {
    this.mapa = L.map('mapa-experiencias-cercanas')
      .setView([40.4168, -3.7038], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this.mapa);

    this.capaMarcadores = L.layerGroup().addTo(this.mapa);
  }

  private obtenerUbicacionUsuario(): void {
    if (!navigator.geolocation) {
      this.mensaje = 'Tu navegador no permite obtener la ubicación.';
      this.cargando = false;
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (posicion) => {
        this.latitudUsuario = posicion.coords.latitude;
        this.longitudUsuario = posicion.coords.longitude;

        this.mapa?.setView(
          [this.latitudUsuario, this.longitudUsuario],
          12
        );

        this.mensaje = 'Buscando experiencias cercanas...';
        this.cargarExperienciasCercanas();
      },
      () => {
        this.mensaje = 'No se ha podido obtener tu ubicación. Comprueba los permisos del navegador.';
        this.cargando = false;
      },
      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  }

    private cargarExperienciasCercanas(): void {
    this.experienciasService.obtenerExperiencias()
      .subscribe({
        next: (respuesta) => {
          const radioMaximoKm = 50;

          const experiencias = respuesta.experiencias.filter(
            (experiencia: Experiencia) => {
              if (
                experiencia.visibilidad !== 'publica' ||
                experiencia.estado !== 'en_curso' ||
                experiencia.latitud === null ||
                experiencia.longitud === null
              ) {
                return false;
              }

              const latitud = Number(experiencia.latitud);
              const longitud = Number(experiencia.longitud);

              if (
                !Number.isFinite(latitud) ||
                !Number.isFinite(longitud) ||
                latitud < -90 || latitud > 90 ||
                longitud < -180 || longitud > 180
              ) {
                return false;
              }

              const distancia = this.calcularDistanciaKm(
                this.latitudUsuario!,
                this.longitudUsuario!,
                latitud,
                longitud
              );

              return distancia <= radioMaximoKm;
            }
          );

          this.mostrarMarcadores(experiencias);

          this.mensaje = experiencias.length > 0
            ? 'Experiencias públicas en curso a menos de 50 km de ti.'
            : 'No hay experiencias públicas en curso a menos de 50 km de ti.';

          this.cargando = false;
        },
        error: () => {
          this.mensaje = 'No se han podido cargar las experiencias.';
          this.cargando = false;
        }
      });
  }
  //Calcula la distancia entre dos puntos GPS en kilómetros. Utiliza la fórmula de Haversine.
  private calcularDistanciaKm(
    latitud1: number,
    longitud1: number,
    latitud2: number,
    longitud2: number
  ): number {
    const radioTierra = 6371;

    const diferenciaLatitud =
      (latitud2 - latitud1) * Math.PI / 180;

    const diferenciaLongitud =
      (longitud2 - longitud1) * Math.PI / 180;

    const a =
      Math.sin(diferenciaLatitud / 2) ** 2 +
      Math.cos(latitud1 * Math.PI / 180) *
      Math.cos(latitud2 * Math.PI / 180) *
      Math.sin(diferenciaLongitud / 2) ** 2;

    const c = 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

    return radioTierra * c;
  }

  private mostrarMarcadores(experiencias: Experiencia[]): void {
    if (!this.mapa || !this.capaMarcadores) {
      return;
    }

    this.capaMarcadores.clearLayers();

    experiencias.forEach((experiencia) => {
      const latitud = Number(experiencia.latitud);
      const longitud = Number(experiencia.longitud);

      if (
        !Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        latitud < -90 || latitud > 90 ||
        longitud < -180 || longitud > 180
      ) {
        return;
      }

        L.circleMarker([latitud, longitud], {
        radius: 8,
        color: '#B42318',
        weight: 2,
        fillColor: '#E53935',
        fillOpacity: 1
      })
        .bindPopup(`
          <strong>${this.escaparHtml(experiencia.titulo)}</strong>
          <br>
          ${this.escaparHtml(experiencia.ubicacion || '')}
          <br>
          <a href="/experiencia/${experiencia.id}">
            Ver experiencia
          </a>
        `)
        .addTo(this.capaMarcadores!);
    });
  }

  private escaparHtml(valor: string): string {
    return valor.replace(/[&<>"']/g, caracter => {
      const entidades: { [key: string]: string } = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return entidades[caracter];
    });
  }

  ngOnDestroy(): void {
    if (this.mapa) {
      this.mapa.remove();
      this.mapa = undefined;
    }
  }
}

