import {
  Component,
  Input,
  OnChanges,
  AfterViewInit,
  OnDestroy,
  SimpleChanges,
  ElementRef,
  ViewChild
} from '@angular/core';

import * as L from 'leaflet';
import { PuntoGPS } from '../../services/experiencias.service';

@Component({
  selector: 'app-mapa-recorrido',
  templateUrl: './mapa-recorrido.component.html',
  styleUrls: ['./mapa-recorrido.component.scss']
})
export class MapaRecorridoComponent
  implements AfterViewInit, OnChanges, OnDestroy {

  // Puntos GPS recibidos desde el componente padre
  @Input() puntos: PuntoGPS[] = [];

  @ViewChild('contenedorMapa')
  private contenedorMapa!: ElementRef<HTMLDivElement>;

  private mapa: L.Map | undefined;
  private capaRecorrido: L.Polyline | undefined;
  private capaMarcadores: L.LayerGroup | undefined;

  private vistaInicializada = false;

  //Se ejecuta cuando el mapa ya existe en el HTML
  ngAfterViewInit(): void {
    this.inicializarMapa();
    this.vistaInicializada = true;
    this.actualizarRecorrido();

    //Recalcular el tamaño del mapa cuando el diseño de la página ya se haya terminado de renderizar.
    window.setTimeout(() => {
      if (this.mapa) {
        this.mapa.invalidateSize(true);
        this.actualizarRecorrido();
      }
    }, 300);
  }

  // Se ejecuta cuando cambia la lista de puntos GPS
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['puntos'] && this.vistaInicializada) {
      this.actualizarRecorrido();
    }
  }

  // Crear el mapa Leaflet
  private inicializarMapa(): void {
    /*this.mapa = L.map('mapa-recorrido').setView(
      [40.4168, -3.7038],
      6
    );*/
    this.mapa = L.map(this.contenedorMapa.nativeElement).setView(
    [40.4168, -3.7038],
      6
    );

    // Añadir el mapa base de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this.mapa);

    this.capaMarcadores = L.layerGroup().addTo(this.mapa);

    // Recalcular las dimensiones cuando el contenedor ya está visible
    setTimeout(() => {
      this.mapa?.invalidateSize(true);
    }, 300);
  }

  // Dibujar el recorrido GPS y sus marcadores
  private actualizarRecorrido(): void {
    if (!this.mapa || !this.capaMarcadores) {
      return;
    }

    // Eliminar el recorrido y los marcadores anteriores
    if (this.capaRecorrido) {
      this.mapa.removeLayer(this.capaRecorrido);
    }

    this.capaMarcadores.clearLayers();

    // Convertir las coordenadas recibidas en posiciones Leaflet
    const posiciones: L.LatLngExpression[] = this.puntos
      .map(punto => [
        Number(punto.latitud),
        Number(punto.longitud)
      ] as L.LatLngExpression)
      .filter(posicion => {
        const [latitud, longitud] = posicion as [number, number];

        return Number.isFinite(latitud) &&
          Number.isFinite(longitud) &&
          latitud >= -90 && latitud <= 90 &&
          longitud >= -180 && longitud <= 180;
      });

    // Si todavía no hay puntos GPS, mostrar el mapa inicial
    if (posiciones.length === 0) {
      return;
    }

    // Dibujar la línea del recorrido
    if (posiciones.length > 1) {
      this.capaRecorrido = L.polyline(posiciones, {
        color: '#245C45',
        weight: 5,
        opacity: 0.8
      }).addTo(this.mapa);
    }

    // Marcador del inicio
    const inicio = posiciones[0];

    L.circleMarker(inicio, {
      radius: 8,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#245C45',
      fillOpacity: 1
    })
      .bindPopup('Inicio del recorrido')
      .addTo(this.capaMarcadores);

    // Marcador del final, si hay más de un punto
    if (posiciones.length > 1) {
      const fin = posiciones[posiciones.length - 1];

      L.circleMarker(fin, {
        radius: 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#D6A84F',
        fillOpacity: 1
      })
        .bindPopup('Última posición registrada')
        .addTo(this.capaMarcadores);
    }

    // Ajustar el zoom para mostrar todo el recorrido
    if (posiciones.length > 1) {
      this.mapa.fitBounds(
        L.latLngBounds(posiciones),
        { padding: [30, 30] }
      );
    } else {
      this.mapa.setView(posiciones[0], 15);
    }
  }

  // Liberar recursos al abandonar el componente
  ngOnDestroy(): void {
    if (this.mapa) {
      this.mapa.remove();
      this.mapa = undefined;
    }
  }
}