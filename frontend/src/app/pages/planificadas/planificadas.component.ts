//Importamos componentes, servicios...
import { Component, OnInit } from '@angular/core';
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

//Representamos cada día que mostraremos en el calendario
interface DiaCalendario {
  fecha: Date;
  numero: number;
  esMesActual: boolean;
  esHoy: boolean;
  tieneExperiencias: boolean;
  esSeleccionado: boolean;
}

@Component({
  selector: 'app-planificadas',
  templateUrl: './planificadas.component.html',
  styleUrls: ['./planificadas.component.scss']
})
export class PlanificadasComponent implements OnInit {

  //Vector de lista completa de experiencias planificadas
  experiencias: Experiencia[] = [];
  //Controlamos el estado de los datos
  cargando = false;
  //Mensaje que mostraremos si ocurre algún error
  mensajeError = '';
  // Mes que estamos visualizando en el calendario. Inicialmente, el actual
  mesActual: Date = new Date();
  //Array que contendrá los días visibles del calendario
  diasCalendario: DiaCalendario[] = [];
  // Fecha seleccionada por el usuario, que será null cuando no haya ningún día seleccionado
  fechaSeleccionada: string | null = null;
  //Texto que introduce el usuario en el buscador
  textoBusqueda = '';
  //Identificador de la experiencia cuya fecha estamos editando
  experienciaEditandoId: number | null = null;
  //Fecha que se está introduciendo en el formulario
  nuevaFechaPrevista = '';
  //Mensaje para informar del resultado de la actualización
  mensajeActualizacion = '';
  //Id de la experiencia que se está actualizando
  actualizandoFechaId: number | null = null;
  //Fecha mínima permitida: hoy, en formato YYYY-MM-DD
  fechaMinima = this.convertirFechaAClave(new Date());


  //Creamos el constructor con el servicio de las experiencias
  constructor(
    private experienciasService: ExperienciasService
  ) {}

  //Al iniciar el componente, cargamos los datos y el calendario
  ngOnInit(): void {
    this.cargarExperienciasPlanificadas();
  }

  //Solicitamos al backend las experiencias planificadas del usuario
  cargarExperienciasPlanificadas(): void {

    this.cargando = true;
    this.mensajeError = '';

    this.experienciasService.obtenerExperienciasPlanificadas().subscribe({

      //Si la petición funciona, almacenamos las experiencias
      next: (respuesta) => {

        this.experiencias = respuesta.experiencias;

        //Cuando hemos recibidos los datos, generamos el calendario
        this.generarCalendario();
        this.cargando = false;
      },

      //Si ocurre un error, mostramos un mensaje
      error: (error) => {

        console.error(
          'Error al cargar las experiencias planificadas:',
          error
        );

        this.mensajeError =
          'No se han podido cargar tus experiencias planificadas.';

        this.cargando = false;
      }
    });
  }

  //Creamos la función para generar los días que aparecerán en el calendario
  generarCalendario(): void {

    const año = this.mesActual.getFullYear();
    const mes = this.mesActual.getMonth();
    //Primer día del mes que estamos visualizando
    const primerDiaMes = new Date(año, mes, 1);
    //Calculamos el desplazamiento para que la semana comience en lunes en lugar de domingo
    const desplazamiento = (primerDiaMes.getDay() + 6) % 7;
    //Primer día visible del calendario
    const fechaInicio = new Date(año, mes, 1 - desplazamiento);
    //Obtenemos la fecha de hoy
    const hoy = new Date();
    //Preparamos un vector con las fechas que tienen experiencias
    const fechasConExperiencias = new Set(
      this.experiencias
        .filter(experiencia => experiencia.fecha_prevista)
        .map(experiencia =>
          this.obtenerClaveFecha(experiencia.fecha_prevista!)
        )
    );

    this.diasCalendario = []; //Vaciamos el calendario anterior

    //Generamos 42 días para completar seis semanas
    for (let i = 0; i < 42; i++) {

      const fecha = new Date(fechaInicio);
      fecha.setDate(fechaInicio.getDate() + i);

      //Convertimos la fecha a formato YYYY-MM-DD
      const claveFecha = this.convertirFechaAClave(fecha);

      //Comprobamos si el día pertenece al mes visualizado
      const esMesActual =
        fecha.getMonth() === mes &&
        fecha.getFullYear() === año;

      //Comprobamos si el día corresponde a hoy
      const esHoy =
        claveFecha === this.convertirFechaAClave(hoy);

      //Comprobamos si hay experiencias previstas para ese día
      const tieneExperiencias =
        fechasConExperiencias.has(claveFecha);

      //Comprobamos si el usuario ha seleccionado ese día
      const esSeleccionado =
        claveFecha === this.fechaSeleccionada;

      //Añadimos el día en el calendario
      this.diasCalendario.push({
        fecha,
        numero: fecha.getDate(),
        esMesActual,
        esHoy,
        tieneExperiencias,
        esSeleccionado
      });
    }
  }

  //Convertimos un objeto Date en una cadena YYYY-MM-DD con la fecha local del navegador
  convertirFechaAClave(fecha: Date): string {
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${año}-${mes}-${dia}`;
  }

  //Creamos la función para obtiener la fecha prevista en formato YYYY-MM-DD, y si el backend devuelve una fecha con hora UTC, convertimos esa hora a la fecha local de calendario
  obtenerClaveFecha(fecha: string): string {

    if (!fecha) {
      return '';
    }

    //Si recibimos una fecha sin hora, ésta no necesita conversión
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return fecha;
    }

    //Si recibimos una fecha ISO con hora, extraemos los componentes y evitamos usar Date.
    const coincidencia = fecha.match(
      /^(\d{4})-(\d{2})-(\d{2})T/
    );

    if (coincidencia) {
      const fechaUTC = new Date(fecha);

      return this.convertirFechaAClave(
        new Date(
          fechaUTC.getUTCFullYear(),
          fechaUTC.getUTCMonth(),
          fechaUTC.getUTCDate()
        )
      );
    }

    return fecha.substring(0, 10);
  }

  //Creamos el método que nos permite seleccionar un día del calendario
  seleccionarDia(fecha: Date): void {

    this.fechaSeleccionada = this.convertirFechaAClave(fecha);
    this.generarCalendario(); //Actualizamos el calendario para reflejar la selección
  }


  //Creamos la función para abrir el formulario para editar la fecha prevista
  editarFechaPrevista(experiencia: Experiencia): void {

    this.experienciaEditandoId = experiencia.id;

    //Recuperamos la fecha actual 
    this.nuevaFechaPrevista = experiencia.fecha_prevista
      ? experiencia.fecha_prevista.substring(0, 10)
      : '';

    this.mensajeActualizacion = '';
  }

  //Cancelamos la edición de la fecha
  cancelarEdicionFecha(): void {

    this.experienciaEditandoId = null;
    this.nuevaFechaPrevista = '';
    this.mensajeActualizacion = '';
  }

  //Guardamos la nueva fecha prevista en el back
  guardarFechaPrevista(experiencia: Experiencia): void {

    if (!this.nuevaFechaPrevista) {
      this.mensajeActualizacion =
        'Selecciona una fecha antes de guardar.';
      return;
    }

    this.actualizandoFechaId = experiencia.id;
    this.mensajeActualizacion = '';

    this.experienciasService.actualizarFechaPrevista(
      experiencia.id,
      this.nuevaFechaPrevista
    ).subscribe({

      next: () => {
        //Actualizamos la fecha en la lista 
        experiencia.fecha_prevista = this.nuevaFechaPrevista;

        this.mensajeActualizacion =
          'Fecha actualizada correctamente.';

        this.experienciaEditandoId = null;
        this.actualizandoFechaId = null;
        this.nuevaFechaPrevista = '';
        //Actualizamos los días marcados en el calendario
        this.generarCalendario();
      },

      error: (error) => { //Mensajes de error

        console.error(
          'Error al actualizar la fecha:',
          error
        );

        this.mensajeActualizacion =
          error.error?.mensaje ||
          'No se ha podido actualizar la fecha.';

        this.actualizandoFechaId = null;
      }
    });
  }


  //Eliminamos la selección y vuelve a mostrar todas las experiencias
  mostrarTodas(): void {
    this.fechaSeleccionada = null;
    this.generarCalendario();
  }

  //Retrocedemos un mes en el calendario
  mesAnterior(): void {
    this.mesActual = new Date(
      this.mesActual.getFullYear(),
      this.mesActual.getMonth() - 1,
      1
    );

    //Al cambiar de mes, eliminamos el filtro anterior
    this.mostrarTodas();
  }

  //Avanzamos un mes en el calendario
  mesSiguiente(): void {
    this.mesActual = new Date(
      this.mesActual.getFullYear(),
      this.mesActual.getMonth() + 1,
      1
    );

    //Si cambiamos de mes, eliminamos el filtro anterior
    this.mostrarTodas();
  }

  //Devuelve las experiencias correspondientes al día que hemos seleccionado en el calendario
  get experienciasFiltradas(): Experiencia[] {

    //Si no hay ningún día seleccionado, las devolvemos todas
    if (!this.fechaSeleccionada) {
      return this.experiencias;
    }

    //Filtramos las experiencias por su fecha prevista
    return this.experiencias.filter(experiencia => {

      if (!experiencia.fecha_prevista) {
        return false;
      }

      return this.obtenerClaveFecha(experiencia.fecha_prevista)
        === this.fechaSeleccionada;
    });
  }

  //Filtramos las experiencias por el texto del buscador. La búsqueda se realiza sobre título, ubicación y categoría.
  get experienciasBuscadas(): Experiencia[] {

    //Convertimos el texto a minúsculas y eliminamos espacios al principio-final
    const texto = this.textoBusqueda.trim().toLowerCase();

    //Aplicamos la búsqueda sobre las experiencias que ya están filtradas por fecha
    return this.experienciasFiltradas.filter(experiencia => {
      const titulo = (experiencia.titulo || '').toLowerCase();
      const ubicacion = (experiencia.ubicacion || '').toLowerCase();
      const categoria = (experiencia.categoria || '').toLowerCase();

      return titulo.includes(texto) ||
             ubicacion.includes(texto) ||
             categoria.includes(texto);
    });
  }

  //Devolvemos el nombre del mes y el año 
  get nombreMesActual(): string {

    return this.mesActual.toLocaleDateString('es-ES', {
      month: 'long',
      year: 'numeric'
    });
  }
}

