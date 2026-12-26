
import {
  Component,
  AfterViewInit,
  OnDestroy
} from '@angular/core';

import * as L from 'leaflet';
import 'leaflet.heat';

import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

@Component({
  selector: 'app-mapa-huella-colectiva',
  templateUrl: './mapa-huella-colectiva.component.html',
  styleUrls: ['./mapa-huella-colectiva.component.scss']
})
export class MapaHuellaColectivaComponent
  implements AfterViewInit, OnDestroy {

  private mapa: L.Map | undefined;
  private capaCalor: L.Layer | undefined;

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
    this.mapa = L.map('mapa-huella-colectiva')
      .setView([40.4168, -3.7038], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this.mapa);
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

        this.mensaje = 'Buscando experiencias de la comunidad...';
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
                experiencia.estado !== 'realizada' ||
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

          this.mostrarMapaCalor(experiencias);

          this.mensaje = experiencias.length > 0
            ? 'Descubre las zonas donde la comunidad ha vivido experiencias.'
            : 'Todavía no hay experiencias realizadas en un radio de 50 km.';

          this.cargando = false;
        },
        error: () => {
          this.mensaje = 'No se han podido cargar las experiencias.';
          this.cargando = false;
        }
      });
  }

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

  private mostrarMapaCalor(experiencias: Experiencia[]): void {
    if (!this.mapa) {
      return;
    }

    if (this.capaCalor) {
      this.mapa.removeLayer(this.capaCalor);
    }

    const puntosCalor: [number, number, number][] =
      experiencias.map((experiencia) => [
        Number(experiencia.latitud),
        Number(experiencia.longitud),
        0.6
      ]);

    this.capaCalor = (L as any).heatLayer(puntosCalor, {
      radius: 28,
      blur: 22,
      maxZoom: 12,
      max: 1.0,
      minOpacity: 0.35,
      gradient: {
        0.2: '#B7DDBB',
        0.4: '#73B98A',
        0.6: '#F2D16B',
        0.8: '#EF914D',
        1.0: '#D94B3D'
      }
    });

    this.capaCalor?.addTo(this.mapa);
  }

  ngOnDestroy(): void {
    if (this.mapa) {
      this.mapa.remove();
      this.mapa = undefined;
    }
  }
}

