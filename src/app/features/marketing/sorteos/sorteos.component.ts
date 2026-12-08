import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  computed,
  signal,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import * as XLSX from 'xlsx';
import confetti from 'canvas-confetti';

import { SorteosService } from '../../../core/services/sorteos.service';

import {
  Sorteo,
  ClienteRuleta,
  ParticipanteExcel,
  ResultadoImportacion
} from '../../../core/models/sorteo.model';

@Component({
  selector: 'app-sorteos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './sorteos.component.html',
  styleUrls: ['./sorteos.component.css']
})
export class SorteosComponent implements OnInit, OnDestroy {

  private readonly sorteosService = inject(SorteosService);

  @ViewChild('ruletaCanvas')
  ruletaCanvas?: ElementRef<HTMLCanvasElement>;

  @ViewChild('panelRuleta')
  panelRuleta?: ElementRef<HTMLElement>;

  // ==========================================
  // ESTADOS
  // ==========================================

  readonly sorteos = signal<Sorteo[]>([]);

  readonly sorteoActual = signal<Sorteo | null>(null);

  readonly participantes = signal<ClienteRuleta[]>([]);

  readonly nombreSorteo = signal('');

  readonly duracionSegundos = signal(20);

  readonly cargando = signal(false);

  readonly procesando = signal(false);

  readonly girando = signal(false);

  readonly mostrarNuevoSorteo = signal(false);

  readonly mostrarGanador = signal(false);

  readonly ganador = signal<ClienteRuleta | null>(null);

  readonly tiempoRestante = signal(0);

  readonly mensajeError = signal('');

  readonly mensajeExito = signal('');

  // ==========================================
  // POPUP PERSONALIZADO
  // ==========================================

  readonly mostrarPopup = signal(false);

  readonly popupTitulo = signal('');

  readonly popupMensaje = signal('');

  readonly popupBoton = signal('Confirmar');

  readonly popupTipo = signal<
    'confirmacion' | 'exito' | 'error'
  >('confirmacion');

  private resolverPopup?: (valor: boolean) => void;

  // ==========================================
  // ESTADOS CALCULADOS
  // ==========================================

  readonly totalParticipantes = computed(
    () => this.participantes().length
  );

  readonly ocupado = computed(
    () =>
      this.cargando() ||
      this.procesando() ||
      this.girando()
  );

  readonly puedeGirar = computed(
    () =>
      !!this.sorteoActual() &&
      this.totalParticipantes() > 0 &&
      !this.ocupado() &&
      !this.mostrarGanador() &&
      !this.mostrarPopup()
  );

  private rotacionActual = 0;

  private animationFrame = 0;

  private dibujoFrame = 0;

  private destruido = false;

  private readonly colores = [

    '#F8BBD0', '#BBDEFB', '#C8E6C9',
    '#FFE0B2', '#D1C4E9', '#B2DFDB',
    '#FFF9C4', '#FFCDD2', '#C5CAE9',
    '#DCEDC8', '#F0F4C3', '#B3E5FC',
    '#E1BEE7', '#FFECB3', '#D7CCC8',
    '#CFD8DC', '#FADADD', '#D4E6F1',
    '#D5F5E3', '#FDEBD0', '#E8DAEF',
    '#D1F2EB', '#FCF3CF', '#F5B7B1',
    '#D6DBDF', '#AED6F1', '#A9DFBF',
    '#F9E79F', '#D2B4DE', '#A3E4D7',
    '#F5CBA7', '#FADBD8', '#D6EAF8',
    '#E8F8F5', '#EBDEF0', '#F6DDCC',
    '#EAF2F8', '#D5F5F6', '#FDF2E9',
    '#E9F7EF'

  ];

  ngOnInit(): void {

    void this.cargarSorteos();

  }

  ngOnDestroy(): void {

    this.destruido = true;

    cancelAnimationFrame(this.animationFrame);

    cancelAnimationFrame(this.dibujoFrame);

    this.resolverPopup?.(false);

    confetti.reset();

  }

  // ==========================================
  // CARGAR SORTEOS
  // ==========================================

  async cargarSorteos(): Promise<void> {

    this.cargando.set(true);

    this.mensajeError.set('');

    try {

      const sorteos =
        await this.sorteosService.listarSorteos();

      this.sorteos.set(sorteos);

      if (sorteos.length > 0) {

        await this.cargarSeleccion(sorteos[0]);

      } else {

        this.sorteoActual.set(null);

        this.participantes.set([]);

        this.nombreSorteo.set('');

        this.duracionSegundos.set(20);

        this.rotacionActual = 0;

      }

    } catch (error) {

      this.mensajeError.set(
        this.obtenerMensajeError(error)
      );

    } finally {

      this.cargando.set(false);

      this.programarDibujo();

    }

  }

  // ==========================================
  // SELECCIONAR SORTEO
  // ==========================================

  async seleccionarSorteo(id: number | string): Promise<void> {

    if (this.ocupado()) return;

    this.cargando.set(true);

    try {

      const sorteo =
        await this.sorteosService.obtenerSorteo(
          Number(id)
        );

      await this.cargarSeleccion(sorteo);

    } catch (error) {

      this.mensajeError.set(
        this.obtenerMensajeError(error)
      );

    } finally {

      this.cargando.set(false);

      this.programarDibujo();

    }

  }

  private async cargarSeleccion(
    sorteo: Sorteo
  ): Promise<void> {

    const participantes =
      await this.sorteosService.listarParticipantes(
        sorteo.id
      );

    this.sorteoActual.set(sorteo);

    this.nombreSorteo.set(sorteo.nombre);

    this.duracionSegundos.set(
      sorteo.duracion_segundos
    );

    this.participantes.set(participantes);

    this.rotacionActual = 0;

    this.ganador.set(null);

    this.mostrarGanador.set(false);

    this.tiempoRestante.set(0);

    this.mensajeError.set('');

    this.programarDibujo();

  }

  // ==========================================
  // NUEVO SORTEO
  // ==========================================

  abrirNuevoSorteo(): void {

    if (this.ocupado()) return;

    this.nombreSorteo.set('');

    this.mostrarNuevoSorteo.set(true);

  }

  cerrarNuevoSorteo(): void {

    if (this.procesando()) return;

    this.mostrarNuevoSorteo.set(false);

    this.nombreSorteo.set(
      this.sorteoActual()?.nombre ?? ''
    );

  }

  async crearSorteo(): Promise<void> {

    if (this.ocupado()) return;

    const nombre = this.nombreSorteo().trim();

    if (!nombre) {

      await this.notificar(
        'error',
        'Nombre requerido',
        'Ingrese el nombre del sorteo.'
      );

      return;

    }

    this.procesando.set(true);

    try {

      const sorteo =
        await this.sorteosService.crearSorteo({
          nombre
        });

      this.sorteos.update(
        lista => [sorteo, ...lista]
      );

      await this.cargarSeleccion(sorteo);

      this.mostrarNuevoSorteo.set(false);

      await this.notificar(
        'exito',
        'Sorteo creado',
        'El sorteo fue creado correctamente.'
      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

      this.programarDibujo();

    }

  }

  // ==========================================
  // GUARDAR NOMBRE
  // ==========================================

  async guardarNombreSorteo(): Promise<void> {

    const sorteo = this.sorteoActual();

    const nombre = this.nombreSorteo().trim();

    if (!sorteo || !nombre || this.ocupado()) {
      return;
    }

    this.procesando.set(true);

    try {

      await this.sorteosService.actualizarNombre(
        sorteo.id,
        nombre
      );

      this.sorteoActual.set({
        ...sorteo,
        nombre
      });

      this.sorteos.update(lista =>
        lista.map(item =>
          item.id === sorteo.id
            ? { ...item, nombre }
            : item
        )
      );

      await this.notificar(
        'exito',
        'Nombre actualizado',
        'Los cambios fueron guardados.'
      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

    }

  }

  // ==========================================
  // GUARDAR DURACION
  // ==========================================

  async guardarDuracion(): Promise<void> {

    const sorteo = this.sorteoActual();

    if (!sorteo || this.ocupado()) return;

    const duracion = Number(
      this.duracionSegundos()
    );

    if (
      !Number.isInteger(duracion) ||
      duracion < 1 ||
      duracion > 3600
    ) {

      await this.notificar(
        'error',
        'Duración incorrecta',
        'Ingrese un valor entre 1 y 3600 segundos.'
      );

      return;

    }

    this.procesando.set(true);

    try {

      await this.sorteosService.actualizarDuracion(
        sorteo.id,
        duracion
      );

      this.sorteoActual.set({
        ...sorteo,
        duracion_segundos: duracion
      });

      this.sorteos.update(lista =>
        lista.map(item =>
          item.id === sorteo.id
            ? {
                ...item,
                duracion_segundos: duracion
              }
            : item
        )
      );

      await this.notificar(
        'exito',
        'Configuración guardada',
        'La duración fue actualizada correctamente.'
      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

    }

  }

  // ==========================================
  // IMPORTAR EXCEL
  // ==========================================

  async importarExcel(event: Event): Promise<void> {

    const input = event.target as HTMLInputElement;

    const archivo = input.files?.[0];

    input.value = '';

    const sorteo = this.sorteoActual();

    if (
      !archivo ||
      !sorteo ||
      this.ocupado()
    ) return;

    this.procesando.set(true);

    try {

      const buffer = await archivo.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: 'array'
      });

      if (!workbook.SheetNames.length) {

        throw new Error(
          'El archivo Excel no contiene hojas.'
        );

      }

      const hoja =
        workbook.Sheets[workbook.SheetNames[0]];

      const filas = XLSX.utils.sheet_to_json<any[]>(
        hoja,
        {
          header: 1,
          defval: '',
          raw: false,
          blankrows: false
        }
      );

      if (filas.length < 2) {

        throw new Error(
          'El archivo no contiene participantes.'
        );

      }

      const encabezadoEstado =
        this.normalizar(filas[0]?.[9]);

      if (encabezadoEstado !== 'ESTADO') {

        throw new Error(
          'La columna J debe tener el encabezado ESTADO.'
        );

      }

      const resultado =
        this.validarParticipantes(filas.slice(1));

      if (!resultado.participantes.length) {

        throw new Error(
          'No se encontraron participantes válidos y aprobados.'
        );

      }

      const confirmado = await this.confirmar(
        'Importar participantes',
        `Participantes válidos: ${resultado.participantes.length}.
         Registros descartados: ${resultado.descartados}.
         Se reemplazarán los participantes anteriores.`,
        'Importar'
      );

      if (!confirmado) return;

      const nombres = resultado.participantes.map(
        participante => participante.nombre_completo
      );

      await this.sorteosService.importarParticipantes(
        sorteo.id,
        nombres
      );

      await this.cargarSeleccion(sorteo);

      await this.notificar(
        'exito',
        'Importación completada',
        `${nombres.length} participantes fueron importados correctamente.`
      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error de importación',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

      this.programarDibujo();

    }

  }

  // ==========================================
  // VALIDAR PARTICIPANTES
  // ==========================================

  private validarParticipantes(
    filas: any[][]
  ): ResultadoImportacion {

    const candidatos: ParticipanteExcel[] = [];

    for (const fila of filas) {

      const nombres = this.limpiarTexto(fila[1]);

      const apellidos = this.limpiarTexto(fila[2]);

      const tipoDocumento =
        this.normalizar(fila[3]);

      const numeroDocumento =
        this.normalizar(fila[4])
          .replace(/[\s.-]/g, '');

      // Columna G: tipo de participante según Google Forms.
      const respuestaCliente = this.normalizar(fila[6]);
      const esCliente = /^SI(?:$|[\s,.;:])/.test(respuestaCliente);
      const noEsCliente = /^NO(?:$|[\s,.;:])/.test(respuestaCliente);

      const boleta = this.limpiarTexto(fila[7]);

      const comprobante =
        this.limpiarTexto(fila[8]);

      const estado = this.normalizar(fila[9]);

      if (estado !== 'APROBADO') continue;

      if (
        !nombres ||
        !apellidos ||
        !tipoDocumento ||
        !numeroDocumento
      ) continue;

      // Solo se exige el comprobante que corresponde al participante.
      if (!esCliente && !noEsCliente) continue;
      if (esCliente && !boleta) continue;
      if (noEsCliente && !comprobante) continue;

      candidatos.push({

        nombre_completo:
          `${nombres} ${apellidos}`,

        documento:
          `${tipoDocumento}:${numeroDocumento}`,

        boleta,

        comprobante,

        estado

      });

    }

    // Identificar comprobantes compartidos
    // entre documentos diferentes.

    const referencias =
      new Map<string, Set<string>>();

    for (const participante of candidatos) {

      const archivos: string[] = [];

      // Las celdas vacías no son referencias de comprobantes.
      if (participante.boleta) {
        archivos.push(`BOLETA:${participante.boleta}`);
      }
      if (participante.comprobante) {
        archivos.push(`PAGO:${participante.comprobante}`);
      }

      for (const archivo of archivos) {

        if (!referencias.has(archivo)) {

          referencias.set(
            archivo,
            new Set<string>()
          );

        }

        referencias
          .get(archivo)!
          .add(participante.documento);

      }

    }

    const documentosBloqueados = new Set<string>();

    for (const documentos of referencias.values()) {

      if (documentos.size > 1) {

        for (const documento of documentos) {

          documentosBloqueados.add(documento);

        }

      }

    }

    // Una participación por documento.

    const documentosRegistrados = new Set<string>();

    const participantes: ParticipanteExcel[] = [];

    for (const participante of candidatos) {

      if (
        documentosBloqueados.has(
          participante.documento
        )
      ) continue;

      if (
        documentosRegistrados.has(
          participante.documento
        )
      ) continue;

      documentosRegistrados.add(
        participante.documento
      );

      participantes.push(participante);

    }

    return {

      participantes,

      descartados:
        filas.length - participantes.length

    };

  }

  // ==========================================
  // NORMALIZAR TEXTOS
  // ==========================================

  private limpiarTexto(valor: unknown): string {

    return String(valor ?? '')
      .trim()
      .replace(/\s+/g, ' ');

  }

  private normalizar(valor: unknown): string {

    return this.limpiarTexto(valor)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();

  }

  // ==========================================
  // PROGRAMAR DIBUJO
  // ==========================================

  private programarDibujo(): void {

    cancelAnimationFrame(this.dibujoFrame);

    if (this.destruido) return;

    this.dibujoFrame = requestAnimationFrame(() => {

      this.dibujarRuleta();

    });

  }

  // ==========================================
  // DIBUJAR RULETA
  // ==========================================

  dibujarRuleta(): void {

    const canvas =
      this.ruletaCanvas?.nativeElement;

    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    canvas.width = 1000;

    canvas.height = 1000;

    const centro = 500;

    const radio = 490;

    const lista = this.participantes();

    const total = lista.length;

    ctx.clearRect(0, 0, 1000, 1000);

    if (!total) {

      ctx.beginPath();

      ctx.arc(
        centro,
        centro,
        radio,
        0,
        Math.PI * 2
      );

      ctx.fillStyle = '#e5e7eb';

      ctx.fill();

      ctx.lineWidth = 5;

      ctx.strokeStyle = '#cbd5e1';

      ctx.stroke();

      ctx.fillStyle = '#64748b';

      ctx.font = 'bold 28px Poppins, Arial';

      ctx.textAlign = 'center';

      ctx.fillText(
        'SIN PARTICIPANTES',
        centro,
        centro + 145
      );

      return;

    }

    const angulo = Math.PI * 2 / total;

    for (let i = 0; i < total; i++) {

      const inicio =
        this.rotacionActual +
        i * angulo -
        Math.PI / 2;

      const fin = inicio + angulo;

      ctx.beginPath();

      ctx.moveTo(centro, centro);

      ctx.arc(
        centro,
        centro,
        radio,
        inicio,
        fin
      );

      ctx.closePath();

      ctx.fillStyle =
        this.colores[i % this.colores.length];

      ctx.fill();

      if (total <= 500) {

        ctx.strokeStyle =
          'rgba(255,255,255,0.9)';

        ctx.lineWidth =
          total > 120 ? 1 : 2;

        ctx.stroke();

      }

      // Evitar saturación visual en sorteos grandes.

      if (total <= 180) {

        ctx.save();

        ctx.translate(centro, centro);

        ctx.rotate(inicio + angulo / 2);

        let tamano = Math.min(
          27,
          Math.max(9, 1700 / total)
        );

        ctx.font =
          `600 ${tamano}px Poppins, Arial`;

        ctx.textAlign = 'right';

        ctx.textBaseline = 'middle';

        ctx.fillStyle = '#263238';

        const nombre =
          this.abreviarNombre(
            lista[i].nombre_completo,
            total
          );

        ctx.fillText(
          nombre,
          radio - 24,
          0,
          310
        );

        ctx.restore();

      }

    }

    ctx.beginPath();

    ctx.arc(
      centro,
      centro,
      radio,
      0,
      Math.PI * 2
    );

    ctx.lineWidth = 6;

    ctx.strokeStyle = '#cbd5e1';

    ctx.stroke();

  }

  // ==========================================
  // ABREVIAR NOMBRE
  // ==========================================

  private abreviarNombre(
    nombre: string,
    total: number
  ): string {

    const palabras = nombre.trim().split(/\s+/);

    if (total <= 25) {

      return nombre.length > 32
        ? nombre.slice(0, 29) + '...'
        : nombre;

    }

    if (total <= 70) {

      return palabras.length > 1
        ? `${palabras[0]} ${palabras[1]}`
        : palabras[0];

    }

    return palabras.length > 1
      ? `${palabras[0]} ${palabras[1][0]}.`
      : palabras[0];

  }

  private numeroAleatorio(maximo: number): number {

    if (
      !Number.isInteger(maximo) ||
      maximo < 1 ||
      maximo > 4294967296
    ) {

      throw new Error(
        'Cantidad de participantes inválida.'
      );

    }

    const rango = 4294967296;

    const limite =
      rango - (rango % maximo);

    const valores = new Uint32Array(1);

    do {

      crypto.getRandomValues(valores);

    } while (valores[0] >= limite);

    return valores[0] % maximo;

  }

  girarRuleta(): void {

    if (!this.puedeGirar()) return;

    const lista = [...this.participantes()];

    const total = lista.length;

    const segundos =
      this.sorteoActual()?.duracion_segundos ?? 20;

    const duracion = segundos * 1000;

    const indiceGanador =
      this.numeroAleatorio(total);

    const participanteGanador =
      lista[indiceGanador];

    const vuelta = Math.PI * 2;

    const anguloSegmento = vuelta / total;

    const centroSegmento =
      indiceGanador * anguloSegmento +
      anguloSegmento / 2;

    const rotacionNormalizada =
      ((this.rotacionActual % vuelta) + vuelta) %
      vuelta;

    const objetivo =
      (vuelta - centroSegmento) % vuelta;

    const diferencia =
      (objetivo - rotacionNormalizada + vuelta) %
      vuelta;

    const vueltasCompletas = Math.max(
      5,
      Math.ceil(segundos / 2)
    );

    const rotacionInicial = this.rotacionActual;

    const rotacionFinal =
      rotacionInicial +
      vueltasCompletas * vuelta +
      diferencia;

    this.girando.set(true);

    this.ganador.set(null);

    this.mostrarGanador.set(false);

    this.tiempoRestante.set(segundos);

    const inicio = performance.now();

    const animar = (ahora: number): void => {

      if (this.destruido) return;

      const transcurrido = ahora - inicio;

      const progreso = Math.min(
        transcurrido / duracion,
        1
      );

      // Aceleración y desaceleración gradual.

      const suavizado =
        progreso * progreso *
        (3 - 2 * progreso);

      this.rotacionActual =
        rotacionInicial +
        (rotacionFinal - rotacionInicial) *
        suavizado;

      this.tiempoRestante.set(
        Math.max(
          0,
          Math.ceil(
            (duracion - transcurrido) / 1000
          )
        )
      );

      this.dibujarRuleta();

      if (progreso < 1) {

        this.animationFrame =
          requestAnimationFrame(animar);

      } else {

        this.rotacionActual =
          rotacionFinal % vuelta;

        this.girando.set(false);

        this.tiempoRestante.set(0);

        this.ganador.set(
          participanteGanador
        );

        this.mostrarGanador.set(true);

        this.dibujarRuleta();

        this.lanzarConfeti();

      }

    };

    this.animationFrame =
      requestAnimationFrame(animar);

  }

  // ==========================================
  // CONFETI
  // ==========================================

  lanzarConfeti(): void {

    confetti({

      particleCount: 180,

      spread: 110,

      startVelocity: 45,

      origin: { x: 0.5, y: 0.6 },

      zIndex: 99999,

      disableForReducedMotion: true,

      colors: [

        '#d6002a',

        '#ffffff',

        '#ffd700',

        '#ff758f',

        '#22c55e',

        '#38bdf8'

      ]

    });

  }

  cerrarGanador(): void {

    this.mostrarGanador.set(false);

    confetti.reset();

  }

  // ==========================================
  // PANTALLA COMPLETA
  // ==========================================

  async pantallaCompleta(): Promise<void> {

    try {

      if (document.fullscreenElement) {

        await document.exitFullscreen();

        return;

      }

      const panel =
        this.panelRuleta?.nativeElement;

      if (panel) {

        await panel.requestFullscreen();

      }

    } catch (error) {

      this.mensajeError.set(
        this.obtenerMensajeError(error)
      );

    }

  }

  // ==========================================
  // LIMPIAR RULETA
  // ==========================================

  async limpiarRuleta(): Promise<void> {

    const sorteo = this.sorteoActual();

    if (!sorteo || this.ocupado()) return;

    const confirmado = await this.confirmar(

      'Limpiar ruleta',

      'Se eliminarán todos los participantes de este sorteo. El nombre y la duración se conservarán.',

      'Limpiar'

    );

    if (!confirmado || this.ocupado()) return;

    this.procesando.set(true);

    try {

      await this.sorteosService.limpiarParticipantes(
        sorteo.id
      );

      this.participantes.set([]);

      this.ganador.set(null);

      this.mostrarGanador.set(false);

      this.tiempoRestante.set(0);

      this.rotacionActual = 0;

      this.programarDibujo();

      await this.notificar(

        'exito',

        'Ruleta limpiada',

        'Todos los participantes fueron eliminados correctamente.'

      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

      this.programarDibujo();

    }

  }

  // ==========================================
  // ELIMINAR SORTEO
  // ==========================================

  async eliminarSorteo(): Promise<void> {

    const sorteo = this.sorteoActual();

    if (!sorteo || this.ocupado()) return;

    const confirmado = await this.confirmar(

      'Eliminar sorteo',

      `Se eliminará "${sorteo.nombre}" y todos sus participantes. Esta acción no se puede deshacer.`,

      'Eliminar'

    );

    if (!confirmado || this.ocupado()) return;

    this.procesando.set(true);

    try {

      await this.sorteosService.eliminarSorteo(
        sorteo.id
      );

      this.sorteoActual.set(null);

      this.participantes.set([]);

      this.ganador.set(null);

      this.mostrarGanador.set(false);

      this.rotacionActual = 0;

      await this.cargarSorteos();

      await this.notificar(

        'exito',

        'Sorteo eliminado',

        'El sorteo fue eliminado correctamente.'

      );

    } catch (error) {

      await this.notificar(
        'error',
        'Error',
        this.obtenerMensajeError(error)
      );

    } finally {

      this.procesando.set(false);

      this.programarDibujo();

    }

  }

  // ==========================================
  // POPUPS PERSONALIZADOS
  // ==========================================

  private confirmar(
    titulo: string,
    mensaje: string,
    boton: string
  ): Promise<boolean> {

    this.popupTipo.set('confirmacion');

    this.popupTitulo.set(titulo);

    this.popupMensaje.set(mensaje);

    this.popupBoton.set(boton);

    return new Promise<boolean>(resolve => {

      this.resolverPopup = resolve;

      this.mostrarPopup.set(true);

    });

  }

  private notificar(
    tipo: 'exito' | 'error',
    titulo: string,
    mensaje: string
  ): Promise<boolean> {

    this.popupTipo.set(tipo);

    this.popupTitulo.set(titulo);

    this.popupMensaje.set(mensaje);

    this.popupBoton.set('Aceptar');

    return new Promise<boolean>(resolve => {

      this.resolverPopup = resolve;

      this.mostrarPopup.set(true);

    });

  }

  responderPopup(respuesta: boolean): void {

    this.mostrarPopup.set(false);

    const resolver = this.resolverPopup;

    this.resolverPopup = undefined;

    resolver?.(respuesta);

  }

  // ==========================================
  // CONTROL DE ERRORES
  // ==========================================

  private obtenerMensajeError(
    error: unknown
  ): string {

    if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error
    ) {

      return String(error.message);

    }

    return String(
      error ?? 'Ocurrió un error inesperado.'
    );

  }

}