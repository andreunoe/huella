
// Importamos Injectable para poder utilizar este servicio
// en otros componentes de Angular.
import { Injectable } from '@angular/core';

// Importamos HttpClient, que permite realizar peticiones HTTP
// desde Angular hacia nuestro backend de Node.js y Express.
import { HttpClient, HttpHeaders  } from '@angular/common/http';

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

// Estructura de una posición GPS registrada
export interface PuntoGPS {
  id: number;
  experiencia_id: number;
  tipo: 'gps';
  latitud: number | string;
  longitud: number | string;
  fecha_registro: string;
}

// INTERFAZ PUNTO GPS
export interface PuntoGPS {
  latitud: string | number;
  longitud: string | number;
  fecha_registro: string;
}

// INTERFAZ EXPERIENCIA
// Define la estructura de una experiencia obtenida de PostgreSQL.
export interface Experiencia {
  id: number;                       //Id de la experiencia
  usuario_id: number;               //Id del usuario propietario
  titulo: string;                   //Título de la experiencia
  descripcion: string | null;      //Descripción, que puede ser nula
  ubicacion: string | null;        //Ubicación, que puede ser nula
  categoria: string | null;        //Categoría
  visibilidad: string;             //Visibilidad de la especiencia
  latitud: number | null;          //Coordenada de latitud
  longitud: number | null;         //Coordenada de longitud
  estado: string;                   //Estado: guardada, planificada, en curso...
                                    
  fecha_experiencia: string | null; //Fecha de realización, puede ser nula
  fecha_inicio: string | null; //Fecha y hora en que comenzó la experiencia
  fecha_fin: string | null;    //Fecha y hora en que terminó la experiencia
  tiempo_acumulado_segundos: number;
  dificultad: string | null;
  distancia: number | null;
  puntos_gps?: PuntoGPS[];
  fecha_reanudacion: string | null;
  fecha_pausa: string | null;
  fecha_creacion: string;           //Fecha de creación del registro
  usuario_nombre: string;           //Nombre del usuario propietario
  fotos: Foto[];                    //Array con las fots asociadas
  guardada?: boolean;
  planificada?: boolean;
  realizada?: boolean;
  en_curso?: boolean;
  etiqueta?: 'guardada' | 'planificada' | 'en_curso' | 'realizada' | null;
  fecha_prevista?: string | null;   //Fecha prevista para realizar la experiencia
  total_realizaciones?: number;
}


//INTERFAZ EXPERIENCIAS: define la estructura completa de la respuesta de la api
export interface RespuestaExperiencias {
  total: number;                    //Número total de experiencias
  experiencias: Experiencia[];     //Lista de experiencias recibidas
}

//Estadísticas de tiempo y distancia del usuario
export interface EstadisticasTiempoDistancia {
  tiempo_total_segundos: number;
  tiempo_medio_segundos: number;
  distancia_total: number;
  distancia_media: number | null;
}


//DECORADOR INJECTABLE: indica a Angular que esta clase puede utilizarse como servicio
@Injectable({
  providedIn: 'root'
})
export class ExperienciasService {

  //Dirección del endpoint de nuestro back Express que devuelve las experiencias almacenadas en PostgreSQL
  private apiUrl = 'http://localhost:3000/api/experiencias';


  //CONSTRUCTOR: con HttpClient realizamos peticiones HTTP
  constructor(private http: HttpClient) { }


  //MÉTODO PARA OBTENER LAS EXPERIENCIAS: realizamos una petición GET al endpoint definido en apiUrl y Observable<RespuestaExperiencias> indica que recibiremos una respuesta con el formato definido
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
  //Obtenemos una experiencia concreta mediante su id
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
  // MÉTODO PARA OBTENER ÚNICAMENTE LAS EXPERIENCIAS PÚBLICAS destinadas a la página Explorar.
  /*obtenerExperienciasPublicas(): Observable<RespuestaExperiencias> {
    return this.http.get<RespuestaExperiencias>(
      `${this.apiUrl}/explorar`
    );
  }*/
  // Obtenemos las experiencias públicas y, si existe, identificamos al usuario.
  obtenerExperienciasPublicas(): Observable<RespuestaExperiencias> {
    const token = localStorage.getItem('huella_token');

    return this.http.get<RespuestaExperiencias>(
      `${this.apiUrl}/explorar`,
      {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {}
      }
    );
  }

  //Creamos una nueva experiencia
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

    //Recuperamos el token del usuario que ha iniciado la sesión
    const token = localStorage.getItem('huella_token');

    //Enviamos la experiencia al back con el token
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

  //Subimos varias fotos de una experiencia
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

  //Guardamos una experiencia de otro usuario
  guardarExperiencia(experienciaId: number): Observable<any> {
    //Recuperamos el token del usuario que ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    //Enviamos la petición al backend para guardar la experiencia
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


  //Iniciamos una experiencia que pertenece al usuario registrado
  iniciarExperiencia(
    experienciaId: number
  ): Observable<{ mensaje: string; experiencia: Experiencia }> {

    //Recuperar el token del usuario que ha iniciado sesión
    const token = localStorage.getItem('huella_token');

    //Enviamos una petición POST al back para iniciar la experiencia
    return this.http.post<{ mensaje: string; experiencia: Experiencia }>(
      `${this.apiUrl}/${experienciaId}/iniciar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }


  //Pausamos una experiencia que está en curso
  pausarExperiencia(
    experienciaId: number
  ): Observable<{ mensaje: string; experiencia: Experiencia }> {
    //Recuperamos el token del usuario autenticado
    const token = localStorage.getItem('huella_token');

    //Enviamos la petición POST al backend para pausar
    return this.http.post<{ mensaje: string; experiencia: Experiencia }>(
      `${this.apiUrl}/${experienciaId}/pausar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }


  //Reanudamos una experiencia que está pausada
  reanudarExperiencia(
    experienciaId: number
  ): Observable<{ mensaje: string; experiencia: Experiencia }> {

    //Recuperar el token del usuario autenticado
    const token = localStorage.getItem('huella_token');

    //Enviar la petición POST al backend para reanudar
    return this.http.post<{ mensaje: string; experiencia: Experiencia }>(
      `${this.apiUrl}/${experienciaId}/reanudar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }


  //Finalizamos una experiencia 
  /*finalizarExperiencia(
    experienciaId: number
  ): Observable<{ mensaje: string; experiencia: Experiencia }> {

    //Recuperar el token del usuario autenticado
    const token = localStorage.getItem('huella_token');
    //Enviamos la petición POST al backend para finalizar
    return this.http.post<{ mensaje: string; experiencia: Experiencia }>(
      `${this.apiUrl}/${experienciaId}/finalizar`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }*/
  finalizarExperiencia(
    experienciaId: number,
    dificultad: string
  ): Observable<{ mensaje: string; experiencia: Experiencia }> {

    // Recuperar el token del usuario autenticado
    const token = localStorage.getItem('huella_token');

    // Enviar la petición POST al backend para finalizar
    return this.http.post<{ mensaje: string; experiencia: Experiencia }>(
      `${this.apiUrl}/${experienciaId}/finalizar`,
      { dificultad },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }


  //Método que nos permite añadir una nota a una experiencia en curso
  anadirNota(
    experienciaId: number,
    contenido: string
  ): Observable<{ mensaje: string; nota: any }> {

    //Recuperamos el token del usuario autenticado
    const token = localStorage.getItem('huella_token');

    //Enviamos la petición POST al backend para guardar la nota
    return this.http.post<{ mensaje: string; nota: any }>(
      `${this.apiUrl}/${experienciaId}/notas`,
      { contenido },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
  //Obtenemos las notas de una experiencia
  obtenerNotas(experienciaId: number): Observable<{
    total: number;
    notas: any[];
  }> {

    const token = localStorage.getItem('huella_token');
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    return this.http.get<{
      total: number;
      notas: any[];
    }>(`${this.apiUrl}/${experienciaId}/notas`, { headers });
  }

  // Registrar una nueva posición GPS
  registrarPosicionGPS(
    experienciaId: number,
    latitud: number,
    longitud: number
  ): Observable<{ mensaje: string; punto: PuntoGPS }> {

    const token = localStorage.getItem('huella_token');

    return this.http.post<{ mensaje: string; punto: PuntoGPS }>(
      `${this.apiUrl}/${experienciaId}/gps`,
      {
        latitud,
        longitud
      },
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
  // Obtener todas las posiciones GPS de una experiencia
  obtenerPosicionesGPS(
    experienciaId: number
  ): Observable<{ total: number; puntos: PuntoGPS[] }> {

    const token = localStorage.getItem('huella_token');

    return this.http.get<{ total: number; puntos: PuntoGPS[] }>(
      `${this.apiUrl}/${experienciaId}/gps`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }

  
  //Planificamos una experiencia indicando la fecha prevista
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
  //Obtenemos las experiencias planificadas del usuario con la sesión iniciada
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

  //Obtenemos las experiencias guardadas del usuario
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
  //Quitamos una experiencia de la lista de guardadas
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

  //Eliminamos una experiencia propia
  eliminarExperiencia(id: number) {
    const token = localStorage.getItem('huella_token');

    const headers = {
      Authorization: `Bearer ${token}`
    };

    return this.http.delete(
      `${this.apiUrl}/${id}`,
      { headers }
    );
  }

  //Obtenemos las experiencias creadas por el usuario que ha iniciado sesión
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


  //Actualizamos la fecha prevista de una experiencia planificada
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

  //Actualizamos los datos de una experiencia 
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

  // Obtenemos las estadísticas de tiempo y distancia del usuario
  obtenerEstadisticasTiempoDistancia(): Observable<EstadisticasTiempoDistancia> {

    const token = localStorage.getItem('huella_token');

    return this.http.get<EstadisticasTiempoDistancia>(
      `${this.apiUrl}/estadisticas`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );
  }
}

