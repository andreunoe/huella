//Importamos componentes, observables...
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

//Datos para registrar un usuario
export interface DatosRegistro {
  nombre: string;
  email: string;
  password: string;
}

//Datos para iniciar sesión
export interface DatosLogin {
  email: string;
  password: string;
}

//Datos para actualizar el perfil del usuario
export interface DatosActualizarPerfil {
  nombre: string;
  email: string;
}

//Información pública de un usuario
export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: string;
  fecha_creacion: string;
}

//Respuesta que devuelve el back al registrar un nuevo usuario
export interface RespuestaRegistro {
  mensaje: string;
  usuario: Usuario;
}

//Respuesta del inicio de sesión de un usuario
export interface RespuestaLogin {
  mensaje: string;
  token: string;
  usuario: Usuario;
}

//Respuesta al consultar el perfil
export interface RespuestaPerfil {
  usuario: Usuario;
}

//Respuesta al actualizar el perfil
export interface RespuestaActualizarPerfil {
  mensaje: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  //Direcciones de los endpoints del backend
  private apiUrlRegistro = 'http://localhost:3000/api/usuarios/registro';
  private apiUrlLogin = 'http://localhost:3000/api/usuarios/login';
  private apiUrlPerfil = 'http://localhost:3000/api/usuarios/perfil';

  constructor(private http: HttpClient) {}

  //Registramos un nuevo usuario
  registrarUsuario(datos: DatosRegistro): Observable<RespuestaRegistro> {
    return this.http.post<RespuestaRegistro>(
      this.apiUrlRegistro,
      datos
    );
  }

  //Iniciamos sesión
  iniciarSesion(datos: DatosLogin): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(
      this.apiUrlLogin,
      datos
    );
  }

  //Obtenemos los datos del perfil del usuario con la sesión iniciada
  obtenerPerfil(): Observable<RespuestaPerfil> {
    return this.http.get<RespuestaPerfil>(
      this.apiUrlPerfil,
      { headers: this.obtenerHeaders() }
    );
  }

  //Actualizamos el nombre y el email del usuario 
  actualizarPerfil(
    datos: DatosActualizarPerfil
  ): Observable<RespuestaActualizarPerfil> {
    return this.http.put<RespuestaActualizarPerfil>(
      this.apiUrlPerfil,
      datos,
      { headers: this.obtenerHeaders() }
    );
  }

  //Obtenemos las cabeceras con el token del usuario
  private obtenerHeaders(): HttpHeaders {
    const token = localStorage.getItem('huella_token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}

