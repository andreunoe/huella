//Importamos componentes y servicios
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { UsuariosService } from '../../services/usuarios.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {

  //Datos introducidos por el usuario
  email = '';
  password = '';

  //Mensajes UX
  mensajeError = '';
  mensajeExito = '';

  //Indicamos si se está procesando el inicio de sesión
  iniciandoSesion = false;

  //Cargamos el servicio de usuarios
  constructor(private usuariosService: UsuariosService, private router: Router) {}

  //Creamos la función que se ejecuta al enviar el formulario
  iniciarSesion(): void {

    //Limpiamos los mensajes anteriores
    this.mensajeError = '';
    this.mensajeExito = '';

    //Comprobamos que los campos estén completos
    if (!this.email.trim() || !this.password) {
      this.mensajeError = 'Introduce tu correo electrónico y contraseña.';
      return;
    }

    //Evitamos que los envíos puedan estar repetidos
    if (this.iniciandoSesion) {
      return;
    }

    this.iniciandoSesion = true;

    //Preparamos los datos que enviaremos al back
    const datos = {
      email: this.email.trim(),
      password: this.password
    };

    //Enviamos las credenciales al backend
    this.usuariosService.iniciarSesion(datos).subscribe({

      //Si el inicio de sesión es correcto
      next: (respuesta) => {
        localStorage.setItem('huella_token', respuesta.token); //Guardamos el token JWT en el almacenamiento local

        //Guardamos los datos públicos del usuario
        localStorage.setItem(
          'huella_usuario',
          JSON.stringify(respuesta.usuario)
        );

        this.mensajeExito = respuesta.mensaje;
        this.mensajeError = '';
        this.iniciandoSesion = false;

        console.log('Usuario autenticado:', respuesta.usuario);

        // Redirigimos al usuario a la página de Inicio
        this.router.navigate(['/inicio']);
      },

      //Si se produce algún error, mostramos los correspondientes mensajes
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


