import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ColeccionesService,
  DetalleColeccion
} from '../../services/colecciones.service';

@Component({
  selector: 'app-detalle-coleccion',
  templateUrl: './detalle-coleccion.component.html',
  styleUrls: ['./detalle-coleccion.component.scss']
})
export class DetalleColeccionComponent implements OnInit {

  detalle: DetalleColeccion | null = null;

  cargando: boolean = false;
  error: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private coleccionesService: ColeccionesService
  ) {}

  ngOnInit(): void {
    this.cargarColeccion();
  }

  cargarColeccion(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || isNaN(id)) {
      this.error = 'El identificador de la colección no es válido.';
      return;
    }

    this.cargando = true;
    this.error = '';

    this.coleccionesService.obtenerColeccionPorId(id).subscribe({
      next: (respuesta) => {
        this.detalle = respuesta;
        this.cargando = false;
      },
      error: (error) => {
        console.error('Error al cargar la colección:', error);
        this.error = 'No se ha podido cargar la colección.';
        this.cargando = false;
      }
    });
  }

  volver(): void {
    this.router.navigate(['/mis-colecciones']);
  }
}
