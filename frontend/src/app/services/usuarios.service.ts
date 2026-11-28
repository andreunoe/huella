/*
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
*/


import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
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

// Datos para actualizar el perfil
export interface DatosActualizarPerfil {
  nombre: string;
  email: string;
}

// Información pública de un usuario
export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: string;
  fecha_creacion: string;
}

// Respuesta que devuelve el backend al registrar
export interface RespuestaRegistro {
  mensaje: string;
  usuario: Usuario;
}

// Respuesta del inicio de sesión
export interface RespuestaLogin {
  mensaje: string;
  token: string;
  usuario: Usuario;
}

// Respuesta al consultar el perfil
export interface RespuestaPerfil {
  usuario: Usuario;
}

// Respuesta al actualizar el perfil
export interface RespuestaActualizarPerfil {
  mensaje: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {

  // Direcciones de los endpoints del backend
  private apiUrlRegistro = 'http://localhost:3000/api/usuarios/registro';
  private apiUrlLogin = 'http://localhost:3000/api/usuarios/login';
  private apiUrlPerfil = 'http://localhost:3000/api/usuarios/perfil';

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

  // Obtener los datos del perfil del usuario autenticado
  obtenerPerfil(): Observable<RespuestaPerfil> {
    return this.http.get<RespuestaPerfil>(
      this.apiUrlPerfil,
      { headers: this.obtenerHeaders() }
    );
  }

  // Actualizar el nombre y el email del usuario autenticado
  actualizarPerfil(
    datos: DatosActualizarPerfil
  ): Observable<RespuestaActualizarPerfil> {
    return this.http.put<RespuestaActualizarPerfil>(
      this.apiUrlPerfil,
      datos,
      { headers: this.obtenerHeaders() }
    );
  }

  // Obtener las cabeceras con el token de autenticación
  private obtenerHeaders(): HttpHeaders {
    const token = localStorage.getItem('huella_token');

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }
}

