//Importamos las herramientas necesarias de Angular y servicios
import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import {
  ExperienciasService,
  Experiencia,
  EstadisticasTiempoDistancia
} from '../../services/experiencias.service';

//Definimos las interfaces
interface CategoriaEstadistica {
  nombre: string;
  total: number;
  porcentaje: number;
}

interface MesEstadistica {
  nombre: string;
  total: number;
  porcentaje: number;
}

@Component({
  selector: 'app-estadisticas',
  templateUrl: './estadisticas.component.html',
  styleUrls: ['./estadisticas.component.scss']
})
export class EstadisticasComponent implements OnInit {
  //Variables para mensajes de carga/error
  cargando = false;
  mensajeError = '';

  //Estadísticas de una actividad
  totalRealizadas = 0;
  totalGuardadas = 0;
  totalPlanificadas = 0;
  totalFotos = 0;

  //Estadísticas de tiempo y distancia
  tiempoTotal: number | null = null;
  tiempoMedio: number | null = null;
  distanciaTotal: number | null = null;
  distanciaMedia: number | null = null;

  //Estadísticas de descubrimientos
  lugaresDescubiertos = 0;

  //Datos para las gráficas
  categoriasMasUsadas: CategoriaEstadistica[] = [];
  experienciasPorMes: MesEstadistica[] = [];

  //Creamos el constructor
  constructor(
    private experienciasService: ExperienciasService
  ) {}

  ngOnInit(): void {
    this.cargarEstadisticas();
  }

  //Creamos la función para cargar las estadísticas
  cargarEstadisticas(): void {
    this.cargando = true;
    this.mensajeError = '';

    forkJoin({
      propias: this.experienciasService.obtenerMisExperiencias(),
      guardadas: this.experienciasService.obtenerExperienciasGuardadas(),
      planificadas: this.experienciasService.obtenerExperienciasPlanificadas(),
      estadisticas: this.experienciasService.obtenerEstadisticasTiempoDistancia()
    }).subscribe({
      next: (respuesta: any) => {

        const experiencias: Experiencia[] =
          respuesta.propias.experiencias || [];

        const realizadas = experiencias.filter(
          experiencia => experiencia.estado === 'realizada'
        );

        //Totales de actividad
        this.totalRealizadas = realizadas.length;
        this.totalGuardadas = respuesta.guardadas.experiencias?.length || 0;
        this.totalPlanificadas = respuesta.planificadas.experiencias?.length || 0;

        //Número de fotografías en las experiencias del usuario
        this.totalFotos = experiencias.reduce(
          (total, experiencia) =>
            total + (experiencia.fotos?.length || 0),
          0
        );

        //Lugares descubiertos: ubicaciones diferentes
        const lugares = realizadas
          .map(experiencia => experiencia.ubicacion?.trim().toLowerCase())
          .filter((ubicacion): ubicacion is string =>
            !!ubicacion
          );

        this.lugaresDescubiertos = new Set(lugares).size;

        //Categorías más utilizadas en experiencias realizadas
        this.calcularCategorias(realizadas);

        //Experiencias realizadas al mes
        this.calcularExperienciasPorMes(realizadas);

        //Estadísticas de tiempo y distancia
        const estadisticas: EstadisticasTiempoDistancia = respuesta.estadisticas;

        //Convertimos los segundos a horas y redondeamos a dos decimales
        this.tiempoTotal = Number(
          (Number(estadisticas.tiempo_total_segundos) / 3600).toFixed(2)
        );

        this.tiempoMedio = Number(
          (Number(estadisticas.tiempo_medio_segundos) / 3600).toFixed(2)
        );

        //Las distancias se expresan en kilómetros
        this.distanciaTotal = Number(
          Number(estadisticas.distancia_total).toFixed(2)
        );

        this.distanciaMedia = estadisticas.distancia_media === null
          ? null
          : Number(Number(estadisticas.distancia_media).toFixed(2));

        this.cargando = false;
      },
      error: (error) => { //Creamos los mensajes de error
        console.error(
          'Error al cargar las estadísticas:',
          error
        );

        this.mensajeError =
          'No se han podido cargar las estadísticas. Inténtalo de nuevo.';

        this.cargando = false;
      }
    });
  }

  //Creamos la función para calcular las categorías más usadas
  calcularCategorias(experiencias: Experiencia[]): void {

    const contador: { [categoria: string]: number } = {};

    experiencias.forEach(experiencia => {

      const categoria = experiencia.categoria?.trim();

      if (categoria) {
        contador[categoria] = (contador[categoria] || 0) + 1;
      }
    });

    const categorias = Object.entries(contador)
      .map(([nombre, total]) => ({
        nombre,
        total,
        porcentaje: 0
      }))
      .sort((a, b) => b.total - a.total);

    const maximo = categorias.length
      ? categorias[0].total
      : 0;

    this.categoriasMasUsadas = categorias.map(categoria => ({
      ...categoria,
      porcentaje: maximo
        ? (categoria.total / maximo) * 100
        : 0
    }));
  }

  //Creamos la función para calcular el número de experiencias realizadas al mes
  calcularExperienciasPorMes(experiencias: Experiencia[]): void {

    const ahora = new Date();
    const meses: MesEstadistica[] = [];

    //En la gráfica, mostramos los últimos seis meses, incluido el actual
    for (let i = 5; i >= 0; i--) {

      const fecha = new Date(
        ahora.getFullYear(),
        ahora.getMonth() - i,
        1
      );

      const nombre = fecha.toLocaleDateString('es-ES', {
        month: 'short'
      });

      meses.push({
        nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1),
        total: 0,
        porcentaje: 0
      });
    }

    console.log('Experiencias recibidas para la gráfica:', experiencias);
console.log(
  'Fechas de realización:',
  experiencias.map(e => ({
    id: e.id,
    estado: e.estado,
    fecha_experiencia: e.fecha_experiencia
  }))
);

    //Contamos las experiencias según su fecha de realización
    experiencias.forEach(experiencia => {

      if (!experiencia.fecha_experiencia) {
        return;
      }

      const fechaExperiencia = new Date(
        experiencia.fecha_experiencia
      );

      if (isNaN(fechaExperiencia.getTime())) {
        return;
      }

      const diferenciaMeses =
        (ahora.getFullYear() - fechaExperiencia.getFullYear()) * 12 +
        ahora.getMonth() - fechaExperiencia.getMonth();

      if (diferenciaMeses >= 0 && diferenciaMeses < 6) {
        const indice = 5 - diferenciaMeses;
        meses[indice].total++;
      }
    });

    const maximo = Math.max(
      ...meses.map(mes => mes.total),
      0
    );

    this.experienciasPorMes = meses.map(mes => ({
      ...mes,
      porcentaje: maximo
        ? (mes.total / maximo) * 100
        : 0
    }));
  }

  //Creamos una pequeña función para realizar las gráficas de barras 
  obtenerAlturaBarra(porcentaje: number): number {
    return porcentaje > 0 ? Math.max(porcentaje, 5) : 0;
  }
}
