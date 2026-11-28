
import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {

  // Indica si hay una sesión iniciada
  sesionIniciada = false;

  // Controla la visibilidad del menú desplegable
  menuAbierto = false;

  ngOnInit(): void {
    this.comprobarSesion();
  }

  // Comprueba si existe un token de usuario
  comprobarSesion(): void {
    this.sesionIniciada = !!localStorage.getItem('huella_token');
  }

  // Abre o cierra el menú del perfil
  alternarMenu(): void {
    this.menuAbierto = !this.menuAbierto;
  }

  // Cierra la sesión
  cerrarSesion(): void {
    localStorage.removeItem('huella_token');
    localStorage.removeItem('huella_usuario');

    this.sesionIniciada = false;
    this.menuAbierto = false;

    window.location.href = '/';
  }

}

