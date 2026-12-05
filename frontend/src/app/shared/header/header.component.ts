//Importamos los componentes para Angular
import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {

  //Indicamos si hay una sesión iniciada
  sesionIniciada = false;
  //Controlamos visibilidad del menú desplegable del perfil
  menuAbierto = false;

  ngOnInit(): void {
    this.comprobarSesion();
  }

  //Comprobamos si existe un token de usuario
  comprobarSesion(): void {
    this.sesionIniciada = !!localStorage.getItem('huella_token');
  }

  //Abre o cierra el menú del perfil
  alternarMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  //Cerramos la sesión
  cerrarSesion(): void {
    localStorage.removeItem('huella_token');
    localStorage.removeItem('huella_usuario');

    this.sesionIniciada = false;
    this.menuAbierto = false;

    window.location.href = '/';
  }

}

