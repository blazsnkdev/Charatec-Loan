import {
  Component,
  ElementRef,
  ViewChild,
  inject,
  OnInit
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import * as XLSX from 'xlsx';

import {
    EMPRESAS_MARKETPLACE,
    ESTADOS_MARKETPLACE,
    FiltrosMarketplace,
    PedidoMarketplace,
    normalizarSerie,
    serieValida,
    filtrosInicialesMarketplace
} from '../../../core/models/marketplace.model';
import {
    MESES,
    fechaActualPeru
} from '../../../core/models/reporte.model';
import {
  MarketplaceService
} from '../../../core/services/marketplace.service';


@Component({

  selector: 'app-marketplace-listado',

  standalone: true,

  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule
  ],

  templateUrl: './listado.component.html',

  styleUrl: './listado.component.css'

})

export class ListadoMarketplaceComponent implements OnInit {


  // ==========================================
  // SERVICIOS
  // ==========================================

  private readonly servicio = inject(MarketplaceService);


  // ==========================================
  // INPUT DE ARCHIVO
  // ==========================================

  @ViewChild('fileInput')
  fileInput!: ElementRef<HTMLInputElement>;


  // ==========================================
  // CONFIGURACION GENERAL
  // ==========================================

  readonly empresas = EMPRESAS_MARKETPLACE;

  readonly estados = ESTADOS_MARKETPLACE;

  readonly limites = [10, 15, 25, 50, 100];

  readonly periodos = [

    {
      valor: 'HOY',
      nombre: 'HOY'
    },

    {
      valor: 'TODOS',
      nombre: 'LISTADO COMPLETO'
    }

  ];
  readonly periodosCompra = [

    { valor: 'TODOS', nombre: 'TODAS LAS FECHAS' },

    { valor: 'MES', nombre: 'ESTE MES' },

    { valor: 'MES_ESPECIFICO', nombre: 'MES ESPECÍFICO' },

    { valor: 'ANIO', nombre: 'ESTE AÑO' },

    { valor: 'PERSONALIZADO', nombre: 'RANGO DE FECHAS' }

] as const;


readonly meses = MESES;


readonly anios = Array.from(

    { length: 10 },

    (_, i) =>
        Number(fechaActualPeru().slice(0, 4)) - i

);


  // ==========================================
  // FILTROS
  // ==========================================

filtros: FiltrosMarketplace = {

    ...filtrosInicialesMarketplace('CHARATEC'),

    estado: 'TODOS',

    fecha: 'HOY'

};


  // ==========================================
  // REGISTROS
  // ==========================================

  registros: PedidoMarketplace[] = [];
seriesIngresadas: Record<string, string> = {};

entregandoId: string | null = null;

mensajeExito = '';
  facturando = false;
  seleccionados = new Set<string>();
  cargando = false;

  error = '';

  private consultaActual = 0;


  // ==========================================
  // PAGINACION
  // ==========================================

  pagina = 0;

  limite = 10;

  totalRegistros = 0;


  // ==========================================
  // POPUP DE IMPORTACION
  // ==========================================

  popupVisible = false;

  popupMensaje = '';

  popupEstado:
    'CARGANDO' |
    'CORRECTO' |
    'ERROR' = 'CARGANDO';

  importando = false;

  empresaImportacion = '';

  nombreArchivo = '';

  registrosImportados = 0;


  // ==========================================
  // INICIALIZACION
  // ==========================================

  ngOnInit(): void {

    void this.cargar();

  }

// ==========================================
// VALIDAR SI EL PEDIDO PERMITE ENTREGA
// ==========================================

puedeEntregar(item: PedidoMarketplace): boolean {

    const estadoMarketplace =
        (item.estado_marketplace || '')
            .trim()
            .toLowerCase();

    return (

        (
            item.estado === 'PENDIENTE' ||
            item.estado === 'ENVIADO'
        )

        && item.cantidad === 1

        && ![
            'cancelado',
            'cancelados',
            'cancelled',
            'canceled'
        ].includes(estadoMarketplace)

    );

}


// ==========================================
// VALIDAR SERIE INGRESADA
// ==========================================

serieIngresadaValida(id: string): boolean {

    return serieValida(

        this.seriesIngresadas[id] || ''

    );

}


// ==========================================
// REGISTRAR SERIE Y CONFIRMAR ENTREGA
// ==========================================

async confirmarEntrega(
    item: PedidoMarketplace
): Promise<void> {

    if (
        this.facturando || this.entregandoId ||
        this.importando ||
        this.popupVisible ||
        this.cargando
    ) return;


    if (!this.puedeEntregar(item)) {

        this.error =
            'Este pedido no permite registrar una entrega.';

        return;

    }


    if (item.empresa !== this.filtros.empresa) {

        this.error =
            'El pedido no pertenece a la empresa seleccionada.';

        return;

    }


    const serie = normalizarSerie(

        this.seriesIngresadas[item.id] || ''

    );


    if (!serieValida(serie)) {

        this.error =
            'Ingresa un número de serie válido.';

        return;

    }


    // CONFIRMAR OPERACION

    const confirmado = window.confirm(

        `¿Confirmar la entrega del pedido?\n\n` +

        `Empresa: ${item.empresa}\n` +

        `Pedido: ${item.numero_pedido}\n` +

        `Artículo: ${item.articulo}\n` +

        `Serie: ${serie}`

    );


    if (!confirmado) return;


    // CONFIGURAR OPERACION

    this.entregandoId = item.id;

    this.error = '';

    this.mensajeExito = '';


    try {


        // GUARDAR EN SUPABASE

        const actualizado =
            await this.servicio.registrarEntrega(

                item.empresa,

                {

                    id: item.id,

                    serie

                }

            );


        // ACTUALIZAR REGISTRO LOCAL

        this.registros = this.registros.map(

            registro =>

                registro.id === actualizado.id

                    ? actualizado

                    : registro

        );


        // LIMPIAR SERIE TEMPORAL

        delete this.seriesIngresadas[item.id];


        // MENSAJE DE CONFIRMACION

        this.mensajeExito =

            `Pedido ${item.numero_pedido} ` +

            `entregado correctamente. Serie: ${serie}`;


        // MOSTRAR TODOS LOS ESTADOS

        this.filtros.estado = 'TODOS';

        this.pagina = 0;


        // ACTUALIZAR LISTADO

        await this.cargar();


    } catch (e) {


        this.error = this.obtenerError(e);


    } finally {


        this.entregandoId = null;


    }

}


  // ==========================================
  // SELECCIONAR EMPRESA
  // ==========================================

  seleccionarEmpresa(empresa: string): void {

    if (
      this.facturando || this.entregandoId ||
      this.importando ||
      this.popupVisible ||
      this.cargando ||
      this.filtros.empresa === empresa
    ) return;


this.filtros = {

    ...filtrosInicialesMarketplace(empresa),

    estado: 'TODOS',

    fecha: 'HOY'

};

    this.pagina = 0;

    this.registros = [];

    this.totalRegistros = 0;

    this.error = '';


    this.seriesIngresadas = {};
    this.mensajeExito = '';

    void this.cargar();

  }


  // ==========================================
  // CONSULTAR PEDIDOS
  // ==========================================

  async cargar(): Promise<void> {

    this.seleccionados.clear();
    const consulta = ++this.consultaActual;

    const filtros = { ...this.filtros };

    const pagina = this.pagina;

    const limite = this.limite;


    this.cargando = true;

    this.error = '';


    try {

      const resultado = await this.servicio.listar(

        filtros,

        pagina,

        limite

      );


      if (consulta !== this.consultaActual) return;


      this.registros = resultado.registros;

      this.totalRegistros = resultado.total;


    } catch (e) {

      if (consulta !== this.consultaActual) return;


      this.error =
        this.obtenerError(e);


      this.registros = [];

      this.totalRegistros = 0;


    } finally {

      if (consulta === this.consultaActual) {

        this.cargando = false;

      }

    }

  }


  // ==========================================
  // APLICAR FILTROS
  // ==========================================

  aplicarFiltros(): void {

    if (this.facturando || this.entregandoId || this.importando) return;

    this.pagina = 0;

    void this.cargar();

  }
  // ==========================================
// CAMBIAR PERIODO DE COMPRA
// ==========================================

cambiarPeriodoCompra(): void {

    if (this.ocupado) return;

    this.filtros.desde = '';
    this.filtros.hasta = '';

    // MOSTRAR TODO EL HISTORIAL DE ACTUALIZACIONES

    if (this.filtros.periodoCompra !== 'TODOS') {

        this.filtros.fecha = 'TODOS';

    }

    this.aplicarFiltros();

}

// ==========================================
// CAMBIAR FECHA DE ACTUALIZACION
// ==========================================

cambiarFechaActualizacion(): void {

    if (this.ocupado) return;

    if (this.filtros.fecha === 'HOY') {

        this.filtros.periodoCompra = 'TODOS';

        this.filtros.desde = '';

        this.filtros.hasta = '';

    }

    this.aplicarFiltros();

}
// ==========================================
// APLICAR RANGO DE FECHAS DE COMPRA
// ==========================================

cambiarRangoCompra(): void {

    if (this.ocupado) return;

    if (

        this.filtros.desde &&

        this.filtros.hasta &&

        this.filtros.desde > this.filtros.hasta

    ) {

        this.error =
            'La fecha desde no puede superar la fecha hasta.';

        return;

    }

    this.aplicarFiltros();

}


  // ==========================================
  // LIMPIAR FILTROS
  // ==========================================
limpiarFiltros(): void {

    if (this.ocupado) return;

    this.filtros = {

        ...filtrosInicialesMarketplace(
            this.filtros.empresa
        ),

        estado: 'TODOS',

        fecha: 'TODOS'

    };

    this.pagina = 0;

    void this.cargar();

}

  // ==========================================
  // ACTUALIZAR LISTADO
  // ==========================================

  actualizar(): void {

    if (
      this.facturando || this.entregandoId ||
      this.cargando ||
      this.importando
    ) return;


    void this.cargar();

  }


  // ==========================================
  // ABRIR SELECTOR DE ARCHIVO
  // ==========================================

  abrirImportacion(): void {

    if (
      this.facturando || this.entregandoId ||
      this.cargando ||
      this.importando ||
      this.popupVisible
    ) return;


    this.empresaImportacion =
      this.filtros.empresa;


    this.fileInput.nativeElement.value = '';

    this.fileInput.nativeElement.click();

  }


  // ==========================================
  // IMPORTAR ARCHIVO EXCEL
  // ==========================================

  async importarArchivo(
    event: Event
  ): Promise<void> {

    if (this.facturando || this.entregandoId || this.importando) return;


    const input =
      event.target as HTMLInputElement;

    const file = input.files?.[0];


    if (!file) return;


    if (!file.name.toLowerCase().endsWith('.xlsx')) {

      this.error =
        'Selecciona un archivo Excel con extensión .xlsx.';

      input.value = '';

      return;

    }


    if (file.size > 10 * 1024 * 1024) {

      this.error =
        'El archivo Excel no debe superar los 10 MB.';

      input.value = '';

      return;

    }


    // CONFIGURAR IMPORTACION

    const empresa =
      this.empresaImportacion ||
      this.filtros.empresa;


    this.empresaImportacion = empresa;

    this.nombreArchivo = file.name;

    this.registrosImportados = 0;

    this.importando = true;

    this.popupVisible = true;

    this.popupEstado = 'CARGANDO';

    this.error = '';

    this.popupMensaje =
      'Leyendo archivo Excel...';


    try {


      // LEER ARCHIVO

      const buffer =
        await file.arrayBuffer();


      const workbook = XLSX.read(

        buffer,

        {
          type: 'array'
        }

      );


      if (!workbook.SheetNames.length) {

        throw new Error(
          'El archivo no contiene hojas.'
        );

      }


      const sheetName =
        workbook.SheetNames[0];


      const sheet =
        workbook.Sheets[sheetName];


      const filas =
        XLSX.utils.sheet_to_json<
          Record<string, unknown>
        >(sheet, {

          defval: '',

          raw: false,

          blankrows: false

        });


      if (!filas.length) {

        throw new Error(
          'El archivo no contiene pedidos.'
        );

      }


      // VALIDAR Y FILTRAR COLUMNAS

      this.popupMensaje =
        'Validando información de Seller Center...';


      const rows = this.filtrarColumnas(filas);


      // GUARDAR EN SUPABASE

      this.popupMensaje =
        'Guardando pedidos en la base de datos...';


      const cantidad =
        await this.servicio.importarExcel(

          empresa,

          rows

        );


      this.registrosImportados = cantidad;


      // ACTUALIZAR FILTROS
this.filtros = {

    ...filtrosInicialesMarketplace(empresa),

    estado: 'TODOS',

    fecha: 'HOY'

};


      this.pagina = 0;


      // ACTUALIZAR TABLA

      this.popupMensaje =
        'Actualizando listado de pedidos...';


      await this.cargar();


      // IMPORTACION FINALIZADA

      this.popupEstado = 'CORRECTO';

      this.popupMensaje = this.error
        ? 'Importación completada, pero no se pudo actualizar el listado.'
        : `Importación completada. Se procesaron ${cantidad} registros.`;


    } catch (e) {


      this.popupEstado = 'ERROR';

      this.popupMensaje =
        this.obtenerError(e);


    } finally {


      this.importando = false;

      input.value = '';


    }

  }


  // ==========================================
  // FILTRAR COLUMNAS DE SELLER CENTER
  // ==========================================

  private filtrarColumnas(

    filas: Record<string, unknown>[]

  ): Record<string, unknown>[] {


    const columnas = [

      'Item id',

      'SKU del vendedor',

      'Fecha de creacion',

      'N° orden',

      'Orden id',

      'Producto',

      'Fecha limite de despacho',

      'Estado'

    ];


    const normalizar = (valor: string): string =>

      valor
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();


    const encabezados = Object.keys(filas[0]);


    const mapa = new Map(

      encabezados.map(nombre => [

        normalizar(nombre),

        nombre

      ])

    );


    const faltantes = columnas.filter(

      columna => !mapa.has(
        normalizar(columna)
      )

    );


    if (faltantes.length) {

      throw new Error(

        'Faltan columnas del Seller Center: ' +
        faltantes.join(', ')

      );

    }


    const registros = filas.map(fila => {


      const resultado:
        Record<string, unknown> = {};


      for (const columna of columnas) {


        const original = mapa.get(

          normalizar(columna)

        )!;


        resultado[columna] =
          String(fila[original] ?? '').trim();


      }


      return resultado;


    });


    if (registros.some(fila =>

      !fila['Item id'] ||

      !fila['N° orden'] ||

      !fila['SKU del vendedor'] ||

      !fila['Producto']

    )) {

      throw new Error(

        'Existen pedidos con identificadores, SKU o productos incompletos.'

      );

    }


    return registros;

  }


  // ==========================================
  // CERRAR POPUP
  // ==========================================

  cerrarPopup(): void {

    if (this.importando) return;


    this.popupVisible = false;

    this.popupMensaje = '';

    this.nombreArchivo = '';

  }


  // ==========================================
  // FORMATO DE FECHA
  // ==========================================

  formatoFecha(
    valor: string | null | undefined
  ): string {


    if (!valor) return '—';


    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

      const [anio, mes, dia] =
        valor.split('-');

      return `${dia}/${mes}/${anio}`;

    }


    const fecha = new Date(valor);


    if (Number.isNaN(fecha.getTime())) {

      return valor;

    }


    return new Intl.DateTimeFormat(

      'es-PE',

      {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'America/Lima'
      }

    ).format(fecha);

  }


  // ==========================================
  // FORMATO FECHA Y HORA
  // ==========================================

  formatoFechaHora(
    valor: string | null | undefined
  ): string {


    if (!valor) return '—';


    const fecha = new Date(valor);


    if (Number.isNaN(fecha.getTime())) {

      return valor;

    }


    return fecha.toLocaleString(

      'es-PE',

      {
        timeZone: 'America/Lima'
      }

    );

  }


  // ==========================================
  // TOTAL DE PAGINAS
  // ==========================================

  get totalPaginas(): number {

    return Math.max(

      1,

      Math.ceil(
        this.totalRegistros / this.limite
      )

    );

  }


  // ==========================================
  // RANGO DE REGISTROS
  // ==========================================

  get desdeRegistro(): number {

    return this.totalRegistros === 0

      ? 0

      : this.pagina * this.limite + 1;

  }


  get hastaRegistro(): number {

    return Math.min(

      (this.pagina + 1) * this.limite,

      this.totalRegistros

    );

  }


  // ==========================================
  // CAMBIAR FILAS POR PAGINA
  // ==========================================

  cambiarLimite(limite: number): void {

    if (
      this.facturando || this.entregandoId ||
      this.cargando ||
      this.importando ||
      !this.limites.includes(limite)
    ) return;


    this.limite = limite;

    this.pagina = 0;


    void this.cargar();

  }


  // ==========================================
  // PAGINA ANTERIOR
  // ==========================================

  anterior(): void {

    if (
      this.facturando || this.entregandoId ||
      this.pagina <= 0 ||
      this.cargando ||
      this.importando
    ) return;


    this.pagina--;


    void this.cargar();

  }


  // ==========================================
  // PAGINA SIGUIENTE
  // ==========================================

  siguiente(): void {

    if (
      this.facturando || this.entregandoId ||

      this.pagina + 1 >= this.totalPaginas ||

      this.cargando ||

      this.importando

    ) return;


    this.pagina++;


    void this.cargar();

  }


  // ==========================================
  // CONTROL DE ERRORES
  // ==========================================

  // FACTURACION MASIVA (selección de la página actual)
  get ocupado(): boolean {
    return this.facturando || this.entregandoId !== null ||
      this.cargando || this.importando || this.popupVisible;
  }

  puedeFacturar(item: PedidoMarketplace): boolean {
    return item.empresa === this.filtros.empresa &&
      item.estado === 'ENTREGADO' && !!item.serie?.trim() &&
      !['cancelado', 'cancelados', 'cancelled', 'canceled'].includes(
        (item.estado_marketplace || '').trim().toLowerCase()
      );
  }

  get facturables(): PedidoMarketplace[] {
    return this.registros.filter(item => this.puedeFacturar(item));
  }

  get todosSeleccionados(): boolean {
    const items = this.facturables;
    return items.length > 0 && items.every(item => this.seleccionados.has(item.id));
  }

  seleccionarPedido(item: PedidoMarketplace, marcado: boolean): void {
    if (this.ocupado || !this.puedeFacturar(item)) return;
    if (marcado) this.seleccionados.add(item.id);
    else this.seleccionados.delete(item.id);
  }

  seleccionarTodos(marcado: boolean): void {
    if (this.ocupado) return;
    this.seleccionados = new Set(marcado ? this.facturables.map(item => item.id) : []);
  }

  async confirmarFacturacion(): Promise<void> {
    if (this.ocupado || !this.seleccionados.size) return;
    const empresa = this.filtros.empresa;
    const ids = [...this.seleccionados];
    if (!ids.every(id => this.facturables.some(item => item.id === id))) {
      this.error = 'La selección contiene pedidos no disponibles para facturar.';
      return;
    }
    if (!window.confirm(`¿Marcar ${ids.length} pedidos de ${empresa} como FACTURADO?`)) return;
    this.facturando = true;
    this.error = '';
    this.mensajeExito = '';
    try {
      const cantidad = await this.servicio.facturarPedidos(empresa, ids);
      this.seleccionados.clear();
      this.mensajeExito = `Se marcaron ${cantidad} pedidos como FACTURADO.`;
      this.filtros.estado = 'TODOS';
      this.pagina = 0;
      await this.cargar();
    } catch (e) {
      this.error = this.obtenerError(e);
    } finally {
      this.facturando = false;
    }
  }

  private obtenerError(e: unknown): string {

    if (e instanceof Error) {

      return e.message;

    }


    if (
      typeof e === 'object' &&
      e !== null &&
      'message' in e
    ) {

      return String(e.message);

    }


    return 'No se pudo completar la operación.';

  }

}
