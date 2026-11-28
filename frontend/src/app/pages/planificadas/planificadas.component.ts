
import { Component, OnInit } from '@angular/core';

// Importamos el servicio y la interfaz de las experiencias.
import {
  ExperienciasService,
  Experiencia
} from '../../services/experiencias.service';

// Representa cada día que mostraremos en el calendario.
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

  // Lista completa de experiencias planificadas.
  experiencias: Experiencia[] = [];

  // Controla el estado de carga de los datos.
  cargando = false;

  // Mensaje que mostraremos si ocurre algún error.
  mensajeError = '';

  // Mes que estamos visualizando en el calendario.
  // Inicialmente será el mes actual.
  mesActual: Date = new Date();

  // Array que contendrá los días visibles del calendario.
  diasCalendario: DiaCalendario[] = [];

  // Fecha seleccionada por el usuario.
  // Será null cuando no haya ningún día seleccionado.
  fechaSeleccionada: string | null = null;

  // Texto que introduce el usuario en el buscador.
  textoBusqueda = '';

  // Identificador de la experiencia cuya fecha estamos editando.
  experienciaEditandoId: number | null = null;

  // Fecha que se está introduciendo en el formulario.
  nuevaFechaPrevista = '';

  // Mensaje para informar del resultado de la actualización.
  mensajeActualizacion = '';

  // Identificador de la experiencia que se está actualizando.
  actualizandoFechaId: number | null = null;

  // Fecha mínima permitida: hoy, en formato YYYY-MM-DD.
  fechaMinima = this.convertirFechaAClave(new Date());


  // Constructor: inyectamos el servicio de experiencias.
  constructor(
    private experienciasService: ExperienciasService
  ) {}

  // Al iniciar el componente cargamos los datos y el calendario.
  ngOnInit(): void {
    this.cargarExperienciasPlanificadas();
  }

  // Solicita al backend las experiencias planificadas del usuario.
  cargarExperienciasPlanificadas(): void {

    this.cargando = true;
    this.mensajeError = '';

    this.experienciasService.obtenerExperienciasPlanificadas().subscribe({

      // Si la petición funciona, almacenamos las experiencias.
      next: (respuesta) => {

        this.experiencias = respuesta.experiencias;

        // Una vez recibidos los datos, generamos el calendario.
        this.generarCalendario();

        this.cargando = false;
      },

      // Si ocurre un error, mostramos un mensaje.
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

  // Genera los días que aparecerán en el calendario.
  generarCalendario(): void {

    const año = this.mesActual.getFullYear();
    const mes = this.mesActual.getMonth();

    // Primer día del mes que estamos visualizando.
    const primerDiaMes = new Date(año, mes, 1);

    // Calculamos el desplazamiento para que la semana
    // comience en lunes en lugar de domingo.
    const desplazamiento = (primerDiaMes.getDay() + 6) % 7;

    // Primer día visible del calendario.
    const fechaInicio = new Date(año, mes, 1 - desplazamiento);

    // Obtenemos la fecha de hoy.
    const hoy = new Date();

    // Preparamos un array con las fechas que tienen experiencias.
    const fechasConExperiencias = new Set(
      this.experiencias
        .filter(experiencia => experiencia.fecha_prevista)
        .map(experiencia =>
          this.obtenerClaveFecha(experiencia.fecha_prevista!)
        )
    );

    // Vaciamos el calendario anterior.
    this.diasCalendario = [];

    // Generamos 42 días para completar seis semanas.
    for (let i = 0; i < 42; i++) {

      const fecha = new Date(fechaInicio);
      fecha.setDate(fechaInicio.getDate() + i);

      // Convertimos la fecha a un formato YYYY-MM-DD.
      const claveFecha = this.convertirFechaAClave(fecha);

      // Comprobamos si el día pertenece al mes visualizado.
      const esMesActual =
        fecha.getMonth() === mes &&
        fecha.getFullYear() === año;

      // Comprobamos si el día corresponde a hoy.
      const esHoy =
        claveFecha === this.convertirFechaAClave(hoy);

      // Comprobamos si hay experiencias previstas para ese día.
      const tieneExperiencias =
        fechasConExperiencias.has(claveFecha);

      // Comprobamos si el usuario ha seleccionado ese día.
      const esSeleccionado =
        claveFecha === this.fechaSeleccionada;

      // Añadimos el día al calendario.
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

  // Convierte un objeto Date en una cadena YYYY-MM-DD
  // utilizando la fecha local del navegador.
  convertirFechaAClave(fecha: Date): string {

    const año = fecha.getFullYear();

    const mes = String(fecha.getMonth() + 1).padStart(2, '0');

    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${año}-${mes}-${dia}`;
  }

    // Obtiene la fecha prevista en formato YYYY-MM-DD.
  // Si el backend devuelve una fecha con hora UTC,
  // convertimos esa hora a la fecha local de calendario.
  obtenerClaveFecha(fecha: string): string {

    if (!fecha) {
      return '';
    }

    // Si recibimos una fecha sin hora, no necesita conversión.
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return fecha;
    }

    // Si recibimos una fecha ISO con hora,
    // extraemos sus componentes y evitamos usar Date.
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

  // Permite seleccionar un día del calendario.
  seleccionarDia(fecha: Date): void {

    this.fechaSeleccionada = this.convertirFechaAClave(fecha);

    // Actualizamos el calendario para reflejar la selección.
    this.generarCalendario();
  }


  // Abre el formulario para editar la fecha prevista.
  editarFechaPrevista(experiencia: Experiencia): void {

    this.experienciaEditandoId = experiencia.id;

    // Recuperamos la fecha actual sin conversiones de zona horaria.
    this.nuevaFechaPrevista = experiencia.fecha_prevista
      ? experiencia.fecha_prevista.substring(0, 10)
      : '';

    this.mensajeActualizacion = '';
  }

  // Cancela la edición de la fecha.
  cancelarEdicionFecha(): void {

    this.experienciaEditandoId = null;
    this.nuevaFechaPrevista = '';
    this.mensajeActualizacion = '';
  }

  // Guarda la nueva fecha prevista en el backend.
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

        // Actualizamos la fecha en la lista sin recargar la página.
        experiencia.fecha_prevista = this.nuevaFechaPrevista;

        this.mensajeActualizacion =
          'Fecha actualizada correctamente.';

        this.experienciaEditandoId = null;
        this.actualizandoFechaId = null;
        this.nuevaFechaPrevista = '';

        // Actualizamos los días marcados en el calendario.
        this.generarCalendario();
      },

      error: (error) => {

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


  // Elimina la selección y vuelve a mostrar todas las experiencias.
  mostrarTodas(): void {

    this.fechaSeleccionada = null;

    this.generarCalendario();
  }

  // Retrocede un mes en el calendario.
  mesAnterior(): void {

    this.mesActual = new Date(
      this.mesActual.getFullYear(),
      this.mesActual.getMonth() - 1,
      1
    );

    // Al cambiar de mes eliminamos el filtro anterior.
    this.mostrarTodas();
  }

  // Avanza un mes en el calendario.
  mesSiguiente(): void {

    this.mesActual = new Date(
      this.mesActual.getFullYear(),
      this.mesActual.getMonth() + 1,
      1
    );

    // Al cambiar de mes eliminamos el filtro anterior.
    this.mostrarTodas();
  }

  // Devuelve únicamente las experiencias correspondientes
  // al día seleccionado.
  get experienciasFiltradas(): Experiencia[] {

    // Si no hay ningún día seleccionado, devolvemos todas.
    if (!this.fechaSeleccionada) {
      return this.experiencias;
    }

    // Filtramos las experiencias por su fecha prevista.
    return this.experiencias.filter(experiencia => {

      if (!experiencia.fecha_prevista) {
        return false;
      }

      return this.obtenerClaveFecha(experiencia.fecha_prevista)
        === this.fechaSeleccionada;
    });
  }

  // Filtra las experiencias por el texto del buscador.
  // La búsqueda se realiza sobre título, ubicación y categoría.
  get experienciasBuscadas(): Experiencia[] {

    // Convertimos el texto a minúsculas y eliminamos espacios
    // innecesarios al principio y al final.
    const texto = this.textoBusqueda.trim().toLowerCase();

    // Aplicamos la búsqueda sobre las experiencias que ya
    // están filtradas por fecha, si existe una fecha seleccionada.
    return this.experienciasFiltradas.filter(experiencia => {

      const titulo = (experiencia.titulo || '').toLowerCase();

      const ubicacion = (experiencia.ubicacion || '').toLowerCase();

      const categoria = (experiencia.categoria || '').toLowerCase();

      return titulo.includes(texto) ||
             ubicacion.includes(texto) ||
             categoria.includes(texto);
    });
  }

  // Devuelve el nombre del mes y el año para el encabezado.
  get nombreMesActual(): string {

    return this.mesActual.toLocaleDateString('es-ES', {
      month: 'long',
      year: 'numeric'
    });
  }
}

