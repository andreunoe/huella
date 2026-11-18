/*import { Component } from '@angular/core';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.scss']
})
export class RegistroComponent {

  nombre = '';
  email = '';
  password = '';
  confirmarPassword = '';

  mensajeError = '';

  registrarUsuario(): void {
    this.mensajeError = '';

    if (
      !this.nombre ||
      !this.email ||
      !this.password ||
      !this.confirmarPassword
    ) {
      this.mensajeError = 'Todos los campos son obligatorios.';
      return;
    }

    if (this.password !== this.confirmarPassword) {
      this.mensajeError = 'Las contraseñas no coinciden.';
      return;
    }

    if (this.password.length < 8) {
      this.mensajeError = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    // En el siguiente paso conectaremos el formulario con el backend.
    console.log('Formulario de registro validado');
  }
}*/


import { Component } from '@angular/core';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.scss']
})
export class RegistroComponent {

  nombre = '';
  email = '';
  password = '';
  confirmarPassword = '';

  mensajeError = '';
  mensajeExito = '';

  registrando = false;

  constructor(private usuariosService: UsuariosService) {}

  registrarUsuario(): void {

    // Limpiamos los mensajes anteriores
    this.mensajeError = '';
    this.mensajeExito = '';

    // Comprobamos que todos los campos estén completos
    if (
      !this.nombre.trim() ||
      !this.email.trim() ||
      !this.password ||
      !this.confirmarPassword
    ) {
      this.mensajeError = 'Todos los campos son obligatorios.';
      return;
    }

    // Comprobamos que las contraseñas coincidan
    if (this.password !== this.confirmarPassword) {
      this.mensajeError = 'Las contraseñas no coinciden.';
      return;
    }

    // Comprobamos la longitud mínima de la contraseña
    if (this.password.length < 8) {
      this.mensajeError = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    // Evitamos enviar varias peticiones simultáneamente
    if (this.registrando) {
      return;
    }

    this.registrando = true;

    // Preparamos los datos que enviaremos al backend
    const datos = {
      nombre: this.nombre.trim(),
      email: this.email.trim(),
      password: this.password
    };

    // Enviamos los datos al servicio de usuarios
    this.usuariosService.registrarUsuario(datos).subscribe({

      next: (respuesta) => {
        this.mensajeExito = respuesta.mensaje;

        // Limpiamos el formulario después del registro
        this.nombre = '';
        this.email = '';
        this.password = '';
        this.confirmarPassword = '';

        this.registrando = false;
      },

      error: (error) => {

        if (error.status === 409) {
          this.mensajeError = 'Este correo electrónico ya está registrado.';
        } else if (error.status === 0) {
          this.mensajeError = 'No se ha podido conectar con el servidor.';
        } else {
          this.mensajeError =
            error.error?.mensaje || 'Ha ocurrido un error al crear la cuenta.';
        }

        this.registrando = false;
      }

    });
  }
}

