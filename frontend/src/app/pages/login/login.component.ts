
import { Component } from '@angular/core';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {

  // Datos introducidos por el usuario
  email = '';
  password = '';

  // Mensajes para informar al usuario
  mensajeError = '';
  mensajeExito = '';

  // Indica si se está procesando el inicio de sesión
  iniciandoSesion = false;

  // Inyectamos el servicio de usuarios
  constructor(private usuariosService: UsuariosService) {}

  // Función que se ejecuta al enviar el formulario
  iniciarSesion(): void {

    // Limpiamos los mensajes anteriores
    this.mensajeError = '';
    this.mensajeExito = '';

    // Comprobamos que los campos estén completos
    if (!this.email.trim() || !this.password) {
      this.mensajeError = 'Introduce tu correo electrónico y contraseña.';
      return;
    }

    // Evitamos envíos repetidos
    if (this.iniciandoSesion) {
      return;
    }

    this.iniciandoSesion = true;

    // Preparamos los datos que enviaremos al backend
    const datos = {
      email: this.email.trim(),
      password: this.password
    };

    // Enviamos las credenciales al backend
    this.usuariosService.iniciarSesion(datos).subscribe({

      // Si el inicio de sesión es correcto
      next: (respuesta) => {

        // Guardamos el token JWT en el almacenamiento local
        localStorage.setItem('huella_token', respuesta.token);

        // Guardamos los datos públicos del usuario
        localStorage.setItem(
          'huella_usuario',
          JSON.stringify(respuesta.usuario)
        );

        this.mensajeExito = respuesta.mensaje;
        this.mensajeError = '';
        this.iniciandoSesion = false;

        console.log('Usuario autenticado:', respuesta.usuario);
      },

      // Si se produce algún error
      error: (error) => {

        if (error.status === 401) {
          this.mensajeError = 'El email o la contraseña son incorrectos.';
        } else if (error.status === 0) {
          this.mensajeError = 'No se ha podido conectar con el servidor.';
        } else {
          this.mensajeError = error.error?.mensaje ||
            'Ha ocurrido un error al iniciar sesión.';
        }

        this.iniciandoSesion = false;
      }

    });
  }
}


