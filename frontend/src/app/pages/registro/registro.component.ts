//Importamos componentes y servicios
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.scss']
})
export class RegistroComponent {
  //Datos que el usuario inntroduce en el formulario
  nombre = '';
  email = '';
  password = '';
  confirmarPassword = '';
  //Mensajes
  mensajeError = '';
  mensajeExito = '';
  //Estado de registro
  registrando = false;

  constructor(private usuariosService: UsuariosService, private router: Router) {}

  registrarUsuario(): void { //Creamos la función para registrar el usuario

    //Limpiamos los mensajes anteriores
    this.mensajeError = '';
    this.mensajeExito = '';

    //Comprobamos que todos los campos estén completos
    if (
      !this.nombre.trim() ||
      !this.email.trim() ||
      !this.password ||
      !this.confirmarPassword
    ) {
      this.mensajeError = 'Todos los campos son obligatorios.';
      return;
    }

    //Comprobamos que las contraseñas coincidan
    if (this.password !== this.confirmarPassword) {
      this.mensajeError = 'Las contraseñas no coinciden.';
      return;
    }

    //Comprobamos la longitud mínima de la contraseña
    if (this.password.length < 8) {
      this.mensajeError = 'La contraseña debe tener al menos 8 caracteres.';
      return;
    }

    //Evitamos enviar varias peticiones al mismo tiempo
    if (this.registrando) {
      return;
    }

    this.registrando = true;

    //Preparamos los datos que enviaremos al back
    const datos = {
      nombre: this.nombre.trim(),
      email: this.email.trim(),
      password: this.password
    };

    //Enviamos los datos al servicio de usuarios
    this.usuariosService.registrarUsuario(datos).subscribe({

      /*next: (respuesta) => {
        this.mensajeExito = respuesta.mensaje;

        //Limpiamos el formulario después del registro
        this.nombre = '';
        this.email = '';
        this.password = '';
        this.confirmarPassword = '';
        this.registrando = false;
      },*/
      next: (respuesta) => {
        this.mensajeExito = respuesta.mensaje;

        //Iniciamos sesión automáticamente después del registro
        const datosLogin = {
          email: datos.email,
          password: datos.password
        };

        this.usuariosService.iniciarSesion(datosLogin).subscribe({
          next: (respuestaLogin) => {
            //Guardamos el token y los datos del usuario
            localStorage.setItem('huella_token', respuestaLogin.token);
            localStorage.setItem(
              'huella_usuario',
            JSON.stringify(respuestaLogin.usuario)
          );

          //Redirigimos a Mi Perfil
          this.router.navigate(['/perfil']);
          },
          error: () => {
            this.mensajeError =
              'La cuenta se ha creado, pero no se ha podido iniciar sesión automáticamente. Accede desde el formulario de inicio de sesión.';
            this.registrando = false;
          }
        });

        //Limpiamos el formulario
        this.nombre = '';
        this.email = '';
        this.password = '';
        this.confirmarPassword = '';
      },

      error: (error) => { //Mensajes de error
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

