
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// Datos para registrar un usuario
export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

// Datos para iniciar sesión
export interface DatosLogin {
  email: string;
  password: string;
}

// Respuesta que devuelve el backend
export interface RespuestaRegistro {
  mensaje: string;
  usuario: {
    id: number;
    nombre: string;
    email: string;
    rol: string;
    fecha_creacion: string;
  };
}

// Respuesta del inicio de sesión
export interface RespuestaLogin {
  mensaje: string;
  token: string;
  usuario: {
    id: number;
    nombre: string;
    email: string;
    rol: string;
    fecha_creacion: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  // Direcciones de los endpoints del backend
  private apiUrlRegistro = 'http://localhost:3000/api/usuarios/registro';
  private apiUrlLogin = 'http://localhost:3000/api/usuarios/login';

  constructor(private http: HttpClient) {}

  // Registrar un nuevo usuario
  registrarUsuario(datos: DatosRegistro): Observable<RespuestaRegistro> {
    return this.http.post<RespuestaRegistro>(
      this.apiUrlRegistro,
      datos
    );
  }

  // Iniciar sesión
  iniciarSesion(datos: DatosLogin): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(
      this.apiUrlLogin,
      datos
    );
  }
}

