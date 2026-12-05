//Importamos componentes, observables...
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

//Datos de una colección
export interface Coleccion {
  id: number;
  usuario_id: number;
  nombre: string;
  descripcion: string | null;
  fecha_creacion: string;
  total_experiencias?: number;
}

//Datos de una experiencia incluida en una colección
export interface ExperienciaColeccion {
  id: number;
  usuario_id: number;
  titulo: string;
  descripcion: string | null;
  ubicacion: string | null;
  categoria: string | null;
  visibilidad: string;
  estado: string;
  fotos: {
    id: number;
    url: string;
    descripcion: string | null;
    fecha_creacion: string;
    es_portada: boolean;
  }[];
  usuario_nombre: string;
  fecha_agregada: string;
}

//Respuesta al consultar el detalle de una colección
export interface DetalleColeccion {
  coleccion: Coleccion;
  total: number;
  experiencias: ExperienciaColeccion[];
}

@Injectable({
  providedIn: 'root'
})
export class ColeccionesService {

  private apiUrl = 'http://localhost:3000/api/colecciones'; //Indicamos la dirección de las colecciones

  constructor(private http: HttpClient) {}

  //Obtenemos las colecciones del usuario
  obtenerColecciones(): Observable<any> {
    const headers = this.obtenerHeaders();

    return this.http.get<any>(this.apiUrl, { headers });
  }

  //Obtenemos el detalle de una colección
  obtenerColeccionPorId(id: number): Observable<DetalleColeccion> {
    const headers = this.obtenerHeaders();

    return this.http.get<DetalleColeccion>(
      `${this.apiUrl}/${id}`,
      { headers }
    );
  }

  //Crea mos una colección
  crearColeccion(datos: {
    nombre: string;
    descripcion: string;
  }): Observable<any> {
    const headers = this.obtenerHeaders();

    return this.http.post<any>(
      this.apiUrl,
      datos,
      { headers }
    );
  }

  //Añadimos una experiencia a una colección
  agregarExperiencia(
    coleccionId: number,
    experienciaId: number
  ): Observable<any> {
    const headers = this.obtenerHeaders();

    return this.http.post<any>(
      `${this.apiUrl}/${coleccionId}/experiencias`,
      { experiencia_id: experienciaId },
      { headers }
    );
  }

  //Eliminamos una experiencia de una colección
  quitarExperiencia(
    coleccionId: number,
    experienciaId: number
  ): Observable<any> {
    const headers = this.obtenerHeaders();

    return this.http.delete<any>(
      `${this.apiUrl}/${coleccionId}/experiencias/${experienciaId}`,
      { headers }
    );
  }

  //Eliminamos una colección
  eliminarColeccion(id: number): Observable<any> {
    const headers = this.obtenerHeaders();

    return this.http.delete<any>(
      `${this.apiUrl}/${id}`,
      { headers }
    );
  }

  //Obtenemos las cabeceras con el token de autenticación del usuario que ha iniciado la sesión
  private obtenerHeaders(): HttpHeaders {
    const token = localStorage.getItem('huella_token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}
