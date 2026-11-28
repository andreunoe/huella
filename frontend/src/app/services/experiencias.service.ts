
// Importamos Injectable para poder utilizar este servicio
// en otros componentes de Angular.
import { Injectable } from '@angular/core';

// Importamos HttpClient, que permite realizar peticiones HTTP
// desde Angular hacia nuestro backend de Node.js y Express.
import { HttpClient } from '@angular/common/http';

// Importamos Observable, que representa datos que recibiremos
// de forma asíncrona desde el backend.
import { Observable, forkJoin } from 'rxjs';


// INTERFAZ FOTO
// Define la estructura de los datos de cada fotografía
// que devuelve nuestra API.
export interface Foto {
  id: number;                       // Identificador de la fotografía.
  url: string;                      // Dirección o ruta de la imagen.
  descripcion: string | null;      // Descripción; puede estar vacía.
  fecha_creacion: string;           // Fecha en la que se creó el registro.
  es_portada: boolean;
}


// INTERFAZ EXPERIENCIA
// Define la estructura de una experiencia obtenida de PostgreSQL.
export interface Experiencia {
  id: number;                       // Identificador de la experiencia.
  usuario_id: number;               // ID del usuario propietario.
  titulo: string;                   // Título de la experiencia.
  descripcion: string | null;      // Descripción; puede ser nula.
  ubicacion: string | null;        // Ubicación; puede ser nula.
  categoria: string | null;
  visibilidad: string;
  latitud: number | null;          // Coordenada de latitud.
  longitud: number | null;         // Coordenada de longitud.
  estado: string;                   // Estado: guardada, planificada,
                                    // en_curso o realizada.
  fecha_experiencia: string | null; // Fecha de realización; puede ser nula.
  fecha_creacion: string;           // Fecha de creación del registro.
  usuario_nombre: string;           // Nombre del usuario propietario.
  fotos: Foto[];                    // Array con las fotografías asociadas.
  guardada?: boolean;
  fecha_prevista?: string | null;   // Fecha prevista para realizar la experiencia.
}


// INTERFAZ RESPUESTA EXPERIENCIAS
// Define la estructura completa de la respuesta de nuestra API.
export interface RespuestaExperiencias {
  total: number;                    // Número total de experiencias.
  experiencias: Experiencia[];     // Lista de experiencias recibidas.
}


// DECORADOR INJECTABLE
// Indica a Angular que esta clase puede utilizarse como servicio.
// providedIn: 'root' hace que Angular lo registre globalmente,
// por lo que podremos utilizarlo desde cualquier componente.
@Injectable({
  providedIn: 'root'
})
export class ExperienciasService {

  // Dirección del endpoint de nuestro backend Express.
  // Este endpoint devuelve las experiencias almacenadas en PostgreSQL.
  private apiUrl = 'http://localhost:3000/api/experiencias';


  // CONSTRUCTOR
  // Inyectamos HttpClient para poder realizar peticiones HTTP.
  // Angular proporciona automáticamente esta dependencia.
  constructor(private http: HttpClient) { }


  // MÉTODO PARA OBTENER LAS EXPERIENCIAS
  // Realiza una petición GET al endpoint definido en apiUrl.
  //
  // Observable<RespuestaExperiencias> indica que recibiremos
  // una respuesta con el formato definido en nuestra interfaz.
  obtenerExperiencias(): Observable<RespuestaExperiencias> {
    const token = localStorage.getItem('huella_token');

    return this.http.get<RespuestaExperiencias>(
      this.apiUrl,
      {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {}
      }
    );
  }
  // Obtener una experiencia concreta mediante su identificador.
  obtenerExperienciaPorId(id: number): Observable<{ experiencia: Experiencia }> {
    const token = localStorage.getItem('huella_token');

    return this.http.get<{ experiencia: Experiencia }>(
      `${this.apiUrl}/${id}`,
      {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {}
      }
    );
  }

  // Crear una nueva experiencia
  crearExperiencia(datos: {
    titulo: string;
    descripcion?: string;
    ubicacion?: string;
    categoria?: string;
    visibilidad?: string;
    latitud?: number;
    longitud?: number;
    estado?: string;
    fecha_experiencia?: string;
  }): Observable<any> {

    // Recuperar el token del usuario que ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    // Enviar la experiencia al backend con el token de autenticación
    return this.http.post(
      this.apiUrl,
      datos,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  // Subir varias fotografías de una experiencia
  subirFotos(experienciaId: number, archivos: File[]): Observable<any> {

    const token = localStorage.getItem('huella_token');

    const peticiones = archivos.map(archivo => {

      const formulario = new FormData();

      formulario.append('imagen', archivo);

      return this.http.post(
        `${this.apiUrl}/${experienciaId}/fotos`,
        formulario,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

    });

    return forkJoin(peticiones);
  }

  // Guardar una experiencia de otro usuario
  guardarExperiencia(experienciaId: number): Observable<any> {

    // Recuperar el token del usuario que ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    // Enviar la petición al backend para guardar la experiencia
    return this.http.post(
      `${this.apiUrl}/${experienciaId}/guardar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  
  // Planificar una experiencia indicando la fecha prevista
  planificarExperiencia(
    experienciaId: number,
    fechaPrevista: string
  ): Observable<any> {

    const token = localStorage.getItem('huella_token');

    return this.http.post(
      `${this.apiUrl}/${experienciaId}/planificar`,
      {
        fecha_prevista: fechaPrevista
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
  // Obtener las experiencias planificadas del usuario autenticado
  obtenerExperienciasPlanificadas(): Observable<{ experiencias: Experiencia[] }> {

    const token = localStorage.getItem('huella_token');

    return this.http.get<{ experiencias: Experiencia[] }>(
      `${this.apiUrl}/planificadas`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  // Obtener las experiencias guardadas
  obtenerExperienciasGuardadas(): Observable<{ experiencias: Experiencia[] }> {
    const token = localStorage.getItem('huella_token');

    return this.http.get<{ experiencias: Experiencia[] }>(
      `${this.apiUrl}/guardadas`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
  // Quitar una experiencia de la lista de guardadas
  quitarExperienciaGuardada(id: number): Observable<{ mensaje: string }> {
    const token = localStorage.getItem('huella_token');

    return this.http.delete<{ mensaje: string }>(
      `${this.apiUrl}/${id}/guardar`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  // Eliminar una experiencia propia.
  eliminarExperiencia(id: number) {
    const token = localStorage.getItem('huella_token');

    const headers = {
      Authorization: `Bearer ${token}`
    };

    return this.http.delete(
      `${this.apiUrl}/experiencias/${id}`,
      { headers }
    );
  }

  // Obtener únicamente las experiencias creadas por el usuario autenticado
  obtenerMisExperiencias(): Observable<RespuestaExperiencias> {
    const token = localStorage.getItem('huella_token');

    return this.http.get<RespuestaExperiencias>(
      `${this.apiUrl}/mis-experiencias`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }


  // Actualizar la fecha prevista de una experiencia planificada
  actualizarFechaPrevista(
    experienciaId: number,
    fechaPrevista: string
  ): Observable<any> {

    const token = localStorage.getItem('huella_token');

    return this.http.put(
      `${this.apiUrl}/${experienciaId}/planificar`,
      {
        fecha_prevista: fechaPrevista
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  // Actualizar los datos de una experiencia existente
  actualizarExperiencia(
    experienciaId: number,
    datos: {
      titulo: string;
      descripcion?: string;
      ubicacion?: string;
      categoria?: string;
      visibilidad?: string;
      latitud?: number;
      longitud?: number;
      estado?: string;
      fecha_experiencia?: string;
    }
  ): Observable<any> {

    const token = localStorage.getItem('huella_token');

    return this.http.put(
      `${this.apiUrl}/${experienciaId}`,
      datos,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
}

