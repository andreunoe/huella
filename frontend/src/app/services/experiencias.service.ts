
// Importamos Injectable para poder utilizar este servicio
// en otros componentes de Angular.
import { Injectable } from '@angular/core';

// Importamos HttpClient, que permite realizar peticiones HTTP
// desde Angular hacia nuestro backend de Node.js y Express.
import { HttpClient } from '@angular/common/http';

// Importamos Observable, que representa datos que recibiremos
// de forma asíncrona desde el backend.
import { Observable } from 'rxjs';


// INTERFAZ FOTO
// Define la estructura de los datos de cada fotografía
// que devuelve nuestra API.
export interface Foto {
  id: number;                       // Identificador de la fotografía.
  url: string;                      // Dirección o ruta de la imagen.
  descripcion: string | null;      // Descripción; puede estar vacía.
  fecha_creacion: string;           // Fecha en la que se creó el registro.
}


// INTERFAZ EXPERIENCIA
// Define la estructura de una experiencia obtenida de PostgreSQL.
export interface Experiencia {
  id: number;                       // Identificador de la experiencia.
  usuario_id: number;               // ID del usuario propietario.
  titulo: string;                   // Título de la experiencia.
  descripcion: string | null;      // Descripción; puede ser nula.
  ubicacion: string | null;        // Ubicación; puede ser nula.
  latitud: number | null;          // Coordenada de latitud.
  longitud: number | null;         // Coordenada de longitud.
  estado: string;                   // Estado: guardada, planificada,
                                    // en_curso o realizada.
  fecha_experiencia: string | null; // Fecha de realización; puede ser nula.
  fecha_creacion: string;           // Fecha de creación del registro.
  usuario_nombre: string;           // Nombre del usuario propietario.
  fotos: Foto[];                    // Array con las fotografías asociadas.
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

    // Enviamos la petición GET al backend y devolvemos
    // el Observable para que el componente pueda suscribirse.
    return this.http.get<RespuestaExperiencias>(this.apiUrl);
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
}

