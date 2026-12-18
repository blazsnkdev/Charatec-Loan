import {
    Component,
    ElementRef,
    ViewChild,
    OnDestroy,
    AfterViewInit,
    ChangeDetectorRef,
    inject
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';

import Chart from 'chart.js/auto';

import { jsPDF } from 'jspdf';

import { saveAs } from 'file-saver';


import {
    total
} from '../../../core/models/movimiento.model';

import {
    CANALES_REPORTE_VENTAS,
    CRITERIOS_FECHA_GRAFICO_VENTAS,
    columnaFechaVentaReporte,
    MODULOS_REPORTE,
    PERIODOS_REPORTE,
    METRICAS_GRAFICO,
    MESES,
    FiltrosReporte,
    MetricaGrafico,
    TipoGrafico,
    AgrupacionGrafico,
    ResultadoReporte,
    MonedaReporte,
    filtrosIniciales,
    formatoImporte,
    formatoFechaReporte,
    fechaActualPeru,
    sumarDias
} from '../../../core/models/reporte.model';

import {
    ReportesService
} from '../../../core/services/reportes.service';


// ==========================================
// MODELOS INTERNOS
// ==========================================

// TODOS es exclusivo de esta pantalla: el servicio recibe módulos concretos.
type FiltrosGrafico = Omit<FiltrosReporte, 'modulo'> & {
    modulo: FiltrosReporte['modulo'] | 'TODOS';
};

interface ResultadoGrafico {
    modulo: FiltrosGrafico['modulo'];
    filtros: FiltrosGrafico;
    rango: ResultadoReporte['rango'];
    cantidad: number;
}

interface SerieComparativa {
    clave: string;
    nombre: string;
    color: string;
}

interface RegistroGrafico {

    fecha: string;

    valor: number;

    moneda?: MonedaReporte;

    serie?: string;

}


interface FilaGrafico {

    periodo: string;

    pen: number;

    usd: number;

    cantidad: number;

    series: Record<string, number>;

}


@Component({

    selector: 'app-graficos',

    standalone: true,

    imports: [

        FormsModule,

        MatButtonModule,

        MatFormFieldModule,

        MatSelectModule,

        MatInputModule

    ],

    templateUrl: './graficos.component.html',

    styleUrl: './graficos.component.css'

})
export class GraficosComponent
    implements AfterViewInit, OnDestroy {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio =
        inject(ReportesService);

    private readonly cdr =
        inject(ChangeDetectorRef);


    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly modulos = [
        { valor: 'TODOS' as const, nombre: 'TODOS' },
        ...MODULOS_REPORTE
    ];

    readonly periodos = PERIODOS_REPORTE;

    readonly criteriosFechaVentas = CRITERIOS_FECHA_GRAFICO_VENTAS;

    get esFechaAbono(): boolean {
        return this.filtros.modulo === 'ABONOS' ||
            (this.filtros.modulo === 'VENTAS' && this.metrica === 'ABONOS');
    }

    get nombreCriterioFecha(): string {
        const modulo = this.resultado?.modulo ?? this.filtros.modulo;
        if (modulo === 'ABONOS' || this.esFechaAbono) return 'Fecha del abono';
        if (modulo === 'PEDIDOS') return 'Fecha de compra';
        if (modulo === 'MOVIMIENTOS') return 'Fecha de registro';
        if (modulo === 'TODOS') return 'Fechas originales de cada módulo';
        const criterio = this.resultado?.filtros.criterioFecha ??
            this.filtros.criterioFecha;
        return this.criteriosFechaVentas.find(c => c.valor === criterio)?.nombre
            ?? 'Fecha de venta';
    }

    readonly meses = MESES;

    readonly canales = CANALES_REPORTE_VENTAS;

    readonly plataformasMarketplace = [
        '', // TODOS (sin filtro de plataforma en la interfaz)
        'SAGA FALABELLA',
        'MERCADO LIBRE',
        'RIPLEY'
    ] as const;

    get empresasMarketplace(): readonly string[] {

        return this.filtros.canal === 'SAGA FALABELLA'

            ? ['CHARATEC', 'CORPORACION CHARATEC']

            : ['CHARATEC'];

    }

    get empresaMarketplaceFija(): boolean {

        return this.esMarketplace && !!this.filtros.canal &&
            this.filtros.canal !== 'SAGA FALABELLA';

    }

    cambiarPlataforma(): void {

        this.filtros.empresa =
            this.empresaMarketplaceFija
                ? 'CHARATEC'
                : '';

        this.limpiarResultado();

    }

    readonly estadosMarketplace = ['PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FACTURADO', 'CANCELADO'] as const;

    get esMarketplace(): boolean {
        return this.filtros.modulo === 'PEDIDOS';
    }

    get esTodos(): boolean {
        return this.filtros.modulo === 'TODOS';
    }

    get esComparativo(): boolean {
        return this.esTodos || (this.esMarketplace && !this.filtros.canal);
    }

    get seriesComparativas(): readonly SerieComparativa[] {
        if (this.esTodos) {
            return [
                { clave: 'VENTAS', nombre: 'Ventas y separaciones', color: '#C8102E' },
                { clave: 'MOVIMIENTOS', nombre: 'Movimientos', color: '#858585' },
                { clave: 'PEDIDOS', nombre: 'Marketplace', color: '#2563EB' }
            ];
        }
        if (this.esMarketplace && !this.filtros.canal) {
            return [
                { clave: 'SAGA FALABELLA', nombre: 'Saga Falabella', color: '#65A30D' },
                { clave: 'MERCADO LIBRE', nombre: 'Mercado Libre', color: '#CA8A04' },
                { clave: 'RIPLEY', nombre: 'Ripley PE', color: '#9333EA' }
            ];
        }
        return [];
    }

    totalSerie(clave: string): number {
        return this.filas.reduce((s, f) => s + (f.series[clave] ?? 0), 0);
    }

    readonly tiposMovimiento = [

        'PASE',

        'PRESTAMO',

        'VENTA'

    ];

    readonly tiposVenta = [

        'VENTA',

        'SEPARACION'

    ];

    readonly agrupaciones = [

        { valor: 'DIA', nombre: 'Por día' },

        { valor: 'SEMANA', nombre: 'Por semana' },

        { valor: 'MES', nombre: 'Por mes' }

    ] as const;

    readonly anios = Array.from(

        { length: 10 },

        (_, i) =>
            Number(fechaActualPeru().slice(0, 4)) - i

    );


    // ==========================================
    // ESTADOS
    // ==========================================

    filtros: FiltrosGrafico =
        filtrosIniciales();

    metrica: MetricaGrafico =
        'IMPORTE';

    tipoGrafico: TipoGrafico =
        'line';

    agrupacion: AgrupacionGrafico =
        'SEMANA';

    resultado: ResultadoGrafico | null =
        null;

    filas: FilaGrafico[] = [];

    private registrosConsultados: RegistroGrafico[] = [];

    busy = false;

    error = '';

    private destruido = false;

    formatoFecha = formatoFechaReporte;


    // ==========================================
    // REFERENCIA AL CANVAS
    // ==========================================

    @ViewChild('graficoCanvas')
    canvas!: ElementRef<HTMLCanvasElement>;

    private chart: Chart | null = null;


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

    ngAfterViewInit(): void {

        void this.consultar();

    }


    ngOnDestroy(): void {

        this.destruido = true;

        this.chart?.destroy();

    }


    // ==========================================
    // METRICAS DISPONIBLES
    // ==========================================

    get metricasDisponibles() {

        if (this.esTodos) {
            return [
                { valor: 'OPERACIONES' as const, nombre: 'Cantidad de operaciones' },
                { valor: 'UNIDADES' as const, nombre: 'Unidades registradas' }
            ];
        }

        if (this.esMarketplace) {
            return [
                { valor: 'OPERACIONES' as const, nombre: 'Cantidad de pedidos' },
                { valor: 'UNIDADES' as const, nombre: 'Unidades registradas' }
            ];
        }

        return METRICAS_GRAFICO.filter(m => {

            if (this.filtros.modulo === 'ABONOS') {

                return [

                    'IMPORTE',

                    'OPERACIONES'

                ].includes(m.valor);

            }

            if (this.filtros.modulo === 'MOVIMIENTOS') {

                return m.valor !== 'ABONOS';

            }

            return true;

        });

    }


    get nombreMetrica(): string {

        return this.metricasDisponibles.find(

            m => m.valor === this.metrica

        )?.nombre || '';

    }


    get esImporte(): boolean {

        return !this.esTodos && !this.esMarketplace && (this.metrica === 'IMPORTE' ||
            this.metrica === 'ABONOS');

    }


    get mostrarUSD(): boolean {

        return this.esImporte &&

            this.resultado?.modulo === 'MOVIMIENTOS' &&

            this.resultado.filtros.moneda !== 'PEN';

    }


    get mostrarPEN(): boolean {

        return this.esImporte &&

            (

                this.resultado?.modulo !== 'MOVIMIENTOS' ||

                this.resultado.filtros.moneda !== 'USD'

            );

    }


    get totalPEN(): number {

        return this.filas.reduce(

            (s, f) => s + f.pen,

            0

        );

    }


    get totalUSD(): number {

        return this.filas.reduce(

            (s, f) => s + f.usd,

            0

        );

    }


    get totalCantidad(): number {

        return this.filas.reduce(

            (s, f) => s + f.cantidad,

            0

        );

    }


    // ==========================================
    // CAMBIO DE MODULO
    // ==========================================

    cambiarModulo(): void {

        // No arrastrar el criterio de ventas a los demás módulos.
        this.filtros.criterioFecha = 'VENTA';
        this.filtros.tipo = '';

        this.filtros.canal = '';

        this.filtros.estado = '';

        this.filtros.moneda = '';
        this.filtros.empresa = '';

        if (this.esMarketplace) {
            this.filtros.canal = 'SAGA FALABELLA';
        }

        this.metrica = (this.esMarketplace || this.esTodos) ? 'OPERACIONES' : 'IMPORTE';

        this.limpiarResultado();

    }


    // ==========================================
    // CAMBIO DE PERIODO
    // ==========================================

    cambiarPeriodo(): void {

        switch (this.filtros.periodo) {

            case 'HOY':

            case 'SEMANA':

                this.agrupacion = 'DIA';

                break;

            case 'MES':

            case 'MES_ESPECIFICO':

                this.agrupacion = 'SEMANA';

                break;

            case 'ANIO':

            case 'TODOS':

                this.agrupacion = 'MES';

                break;

            case 'PERSONALIZADO':

                this.agrupacion = 'DIA';

                break;

        }

        this.limpiarResultado();

    }


    // ==========================================
    // CAMBIO DE METRICA
    // ==========================================

    cambiarMetrica(): void {

        this.limpiarResultado();

    }


    // ==========================================
    // LIMPIAR RESULTADO
    // ==========================================

    limpiarResultado(): void {

        this.resultado = null;

        this.filas = [];

        this.registrosConsultados = [];

        this.error = '';

        this.chart?.destroy();

        this.chart = null;

    }


    limpiarFiltros(): void {

        this.filtros = filtrosIniciales();

        this.metrica = 'IMPORTE';

        this.agrupacion = 'SEMANA';

        this.tipoGrafico = 'line';

        this.limpiarResultado();

    }


    // ==========================================
    // FORMATO NUMERICO
    // ==========================================

    importe(

        valor: number,

        moneda: MonedaReporte = 'PEN'

    ): string {

        return formatoImporte(valor, moneda);

    }


    private redondear(valor: number): number {

        return Math.round(valor * 100) / 100;

    }


    // ==========================================
    // OBTENER FECHA LOCAL PERU
    // ==========================================

    private fechaPeru(valor: string): string {

        if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

            return valor;

        }

        const partes = new Intl.DateTimeFormat(

            'en-CA',

            {

                timeZone: 'America/Lima',

                year: 'numeric',

                month: '2-digit',

                day: '2-digit'

            }

        ).formatToParts(new Date(valor));

        const parte = (tipo: string) =>

            partes.find(p => p.type === tipo)?.value;

        return `${parte('year')}-${parte('month')}-${parte('day')}`;

    }


    // ==========================================
    // AGRUPAR FECHAS
    // ==========================================

    private clavePeriodo(fecha: string): string {

        if (this.agrupacion === 'MES') {

            return `${fecha.slice(0, 7)}-01`;

        }

        if (this.agrupacion === 'SEMANA') {

            const d = new Date(

                `${fecha}T00:00:00Z`

            );

            const dia = d.getUTCDay();

            return sumarDias(

                fecha,

                dia === 0 ? -6 : 1 - dia

            );

        }

        return fecha;

    }


    private siguientePeriodo(fecha: string): string {

        if (this.agrupacion === 'MES') {

            const d = new Date(

                `${fecha}T00:00:00Z`

            );

            d.setUTCMonth(d.getUTCMonth() + 1);

            return d.toISOString().slice(0, 10);

        }

        return sumarDias(

            fecha,

            this.agrupacion === 'SEMANA' ? 7 : 1

        );

    }


    private etiquetaPeriodo(fecha: string): string {

        if (this.agrupacion === 'MES') {

            return new Intl.DateTimeFormat(

                'es-PE',

                {

                    month: 'short',

                    year: 'numeric',

                    timeZone: 'UTC'

                }

            ).format(

                new Date(`${fecha}T00:00:00Z`)

            );

        }

        if (this.agrupacion === 'SEMANA') {

            let inicio = fecha;

            let fin = sumarDias(fecha, 6);

            const rango = this.resultado?.rango;

            if (rango?.desde && inicio < rango.desde) {

                inicio = rango.desde;

            }

            if (rango?.hasta && fin > rango.hasta) {

                fin = rango.hasta;

            }

            return `${formatoFechaReporte(inicio)} - ${formatoFechaReporte(fin)}`;

        }

        return formatoFechaReporte(fecha);

    }


    // ==========================================
    // CONVERTIR RESULTADO EN REGISTROS
    // ==========================================

    private obtenerRegistros(

        resultado: ResultadoReporte

    ): RegistroGrafico[] {

        // PEDIDOS MARKETPLACE POR FECHA DE COMPRA
        if (resultado.modulo === 'PEDIDOS') {
            const pedidos = resultado.pedidos || [];
            const registros: RegistroGrafico[] = [];
            const ordenes = new Map<string, string>();

            for (const p of pedidos) {
                // Sin fecha válida no es posible asignar un periodo.
                if (!p.fecha_compra || !Number.isFinite(Date.parse(p.fecha_compra))) continue;
                const fecha = this.fechaPeru(p.fecha_compra);

                if (this.metrica === 'UNIDADES') {
                    registros.push({ fecha, valor: Number(p.cantidad) });
                } else {
                    // Una orden por empresa y plataforma, no una por línea.
                    const clave = JSON.stringify([p.empresa, p.canal, p.orden_id || p.numero_pedido]);
                    const anterior = ordenes.get(clave);
                    if (!anterior || fecha < anterior) ordenes.set(clave, fecha);
                }
            }

            if (this.metrica === 'OPERACIONES') {
                for (const fecha of ordenes.values()) {
                    registros.push({ fecha, valor: 1 });
                }
            }

            return registros;
        }

        // ABONOS POR FECHA REAL DEL PAGO

        if (resultado.modulo === 'ABONOS') {

            return resultado.abonos.map(a => ({

                fecha: this.fechaPeru(a.creado_at),

                valor: this.metrica === 'OPERACIONES'

                    ? 1

                    : Number(a.monto),

                moneda: 'PEN'

            }));

        }


        // VENTAS Y SEPARACIONES

        if (resultado.modulo === 'VENTAS') {

            const columnaFecha = columnaFechaVentaReporte(resultado.filtros.criterioFecha);

            return resultado.ventas

                .filter(

                    v => v.estado_entrega !== 'CANCELADO'

                )

                .flatMap(v => {

                    // actualizado_at se incorpora en el modelo de ventas V3.
                    const venta = v as typeof v & { actualizado_at?: string | null };
                    const fechaRegistro = venta[columnaFecha];
                    if (!fechaRegistro || !Number.isFinite(Date.parse(fechaRegistro))) {
                        return [];
                    }

                    let valor = 0;

                    switch (this.metrica) {

                        case 'OPERACIONES':

                            valor = 1;

                            break;

                        case 'UNIDADES':

                            valor = (v.items || [])

                                .reduce(

                                    (s, i) =>
                                        s + Number(i.cantidad),

                                    0

                                );

                            break;

                        default:

                            valor = Number(v.total);

                    }

                    return [{

                        fecha: this.fechaPeru(fechaRegistro),

                        valor,

                        moneda: 'PEN' as const

                    }];

                });

        }


        // MOVIMIENTOS

        return resultado.movimientos.map(m => {

            let valor = 0;

            switch (this.metrica) {

                case 'OPERACIONES':

                    valor = 1;

                    break;

                case 'UNIDADES':

                    valor = (m.items || []).reduce(

                        (s, i) => s + Number(i.cantidad),

                        0

                    );

                    break;

                default:

                    valor = Number(total(m));

            }

            return {

                fecha: this.fechaPeru(m.creado_at),

                valor,

                moneda: m.moneda || 'USD'

            };

        });

    }


    // ==========================================
    // CONSTRUIR PERIODOS Y SERIES
    // ==========================================

    private construirFilas(

        registros: RegistroGrafico[]

    ): void {

        const mapa = new Map<string, FilaGrafico>();

        const fechas = registros.map(r => r.fecha).sort();

        const desde = this.resultado?.rango.desde ||

            fechas[0] ||

            fechaActualPeru();

        const hasta = this.resultado?.rango.hasta ||

            fechas[fechas.length - 1] ||

            desde;


        // INCLUIR PERIODOS SIN OPERACIONES

        let actual = this.clavePeriodo(desde);

        const ultimo = this.clavePeriodo(hasta);

        let limite = 0;

        while (actual <= ultimo) {

            if (++limite > 1500) {

                throw new Error(

                    'El rango es demasiado amplio. Selecciona una agrupación mensual.'

                );

            }

            mapa.set(actual, {

                periodo: this.etiquetaPeriodo(actual),

                pen: 0,

                usd: 0,

                cantidad: 0,

                series: {}

            });

            actual = this.siguientePeriodo(actual);

        }


        // ACUMULAR RESULTADOS

        for (const r of registros) {

            const clave = this.clavePeriodo(r.fecha);

            const fila = mapa.get(clave);

            if (!fila) continue;

            if (r.serie) {
                fila.series[r.serie] = (fila.series[r.serie] ?? 0) + r.valor;
            }

            if (this.esImporte) {

                if (r.moneda === 'USD') {

                    fila.usd += r.valor;

                } else {

                    fila.pen += r.valor;

                }

            } else {

                fila.cantidad += r.valor;

            }

        }


        // REDONDEAR IMPORTES

        this.filas = Array.from(mapa.values())

            .map(f => ({

                ...f,

                pen: this.redondear(f.pen),

                usd: this.redondear(f.usd)

            }));

    }


    // ==========================================
    // CONSULTAR SUPABASE
    // ==========================================

    async consultar(): Promise<void> {

        if (this.busy || this.destruido) return;

        this.busy = true;

        this.limpiarResultado();

        this.cdr.detectChanges();

        try {

            const filtros = { ...this.filtros };

            // La pantalla puede comparar varios módulos/plataformas sin
            // introducir TODOS en las consultas existentes del servicio.
            const consultas: { serie?: string; filtros: FiltrosReporte }[] = [];
            const agregarPedidos = (compararModulos: boolean): void => {
                for (const canal of this.plataformasMarketplace) {
                    if (!canal) continue;
                    consultas.push({
                        serie: compararModulos ? 'PEDIDOS' : canal,
                        filtros: {
                            ...filtros,
                            modulo: 'PEDIDOS',
                            criterioFecha: 'COMPRA',
                            canal,
                            empresa: canal === 'SAGA FALABELLA' ? '' : 'CHARATEC',
                            tipo: '',
                            moneda: '',
                            estado: compararModulos ? '' : filtros.estado
                        }
                    });
                }
            };

            if (filtros.modulo === 'TODOS') {
                if (this.metrica !== 'OPERACIONES' && this.metrica !== 'UNIDADES') {
                    this.metrica = 'OPERACIONES';
                }
                for (const modulo of ['VENTAS', 'MOVIMIENTOS'] as const) {
                    consultas.push({
                        serie: modulo,
                        filtros: {
                            ...filtros,
                            modulo,
                            criterioFecha: 'VENTA',
                            canal: '',
                            empresa: '',
                            estado: '',
                            tipo: '',
                            moneda: ''
                        }
                    });
                }
                agregarPedidos(true);
            } else if (filtros.modulo === 'PEDIDOS' && !filtros.canal) {
                if (this.metrica !== 'OPERACIONES' && this.metrica !== 'UNIDADES') {
                    this.metrica = 'OPERACIONES';
                }
                agregarPedidos(false);
            } else {
                const consulta: FiltrosReporte = { ...filtros, modulo: filtros.modulo };

                if (consulta.modulo === 'PEDIDOS') {
                    consulta.criterioFecha = 'COMPRA';
                    consulta.tipo = '';
                    consulta.moneda = '';
                    if (consulta.canal !== 'SAGA FALABELLA') {
                        consulta.empresa = 'CHARATEC';
                    }
                    if (this.metrica !== 'OPERACIONES' && this.metrica !== 'UNIDADES') {
                        this.metrica = 'OPERACIONES';
                    }
                }

                // PAGOS SEGUN SU FECHA REAL
                if (consulta.modulo === 'VENTAS' && this.metrica === 'ABONOS') {
                    consulta.modulo = 'ABONOS';
                    consulta.estado = '';
                }
                consultas.push({ filtros: consulta });
            }

            const resultados = await Promise.all(consultas.map(async c => ({
                serie: c.serie,
                resultado: await this.servicio.consultar(c.filtros)
            })));

            if (this.destruido) return;

            const primero = resultados[0].resultado;
            if (this.esComparativo) {
                // Un único eje temporal para todas las series. Si un límite
                // no existe, construirFilas lo deduce de los registros.
                const limite = (campo: 'desde' | 'hasta') => {
                    const valores = resultados.map(r => r.resultado.rango[campo]);
                    const sinLimite = valores.findIndex(v => !v);
                    if (sinLimite >= 0) return valores[sinLimite];
                    valores.sort();
                    return valores[campo === 'desde' ? 0 : valores.length - 1];
                };
                this.resultado = {
                    modulo: filtros.modulo,
                    filtros,
                    cantidad: resultados.reduce((s, r) => s + r.resultado.cantidad, 0),
                    rango: { ...primero.rango, desde: limite('desde'), hasta: limite('hasta') }
                };
            } else {
                this.resultado = primero;
            }

            this.registrosConsultados = resultados.flatMap(r =>
                this.obtenerRegistros(r.resultado).map(registro => ({
                    ...registro,
                    serie: r.serie
                }))
            );
            this.construirFilas(this.registrosConsultados);

            this.cdr.detectChanges();

            this.renderizar();

        } catch (e) {

            if (this.destruido) return;

            this.resultado = null;

            this.filas = [];

            this.chart?.destroy();

            this.chart = null;

            const err = e as {

                message?: string

            };

            this.error = err.message ||

                'No fue posible consultar las estadísticas.';

        } finally {

            this.busy = false;

            if (!this.destruido) {

                this.cdr.detectChanges();

            }

        }

    }


    // ==========================================
    // CAMBIAR LINEAS / BARRAS
    // ==========================================

    cambiarTipoGrafico(

        tipo: TipoGrafico

    ): void {

        this.tipoGrafico = tipo;

        if (this.resultado) {

            this.renderizar();

        }

    }


    // ==========================================
    // CAMBIAR AGRUPACION
    // ==========================================

    cambiarAgrupacion(): void {

        if (!this.resultado) return;

        try {

            this.error = '';

            this.construirFilas(

                this.registrosConsultados

            );

            this.renderizar();

        } catch (e) {

            this.limpiarResultado();

            this.error = (e as Error).message;

        }

    }


    // ==========================================
    // RENDERIZAR CHART.JS
    // ==========================================

    private renderizar(): void {

        if (!this.canvas || this.destruido) return;

        this.chart?.destroy();

        this.chart = null;

        const lineal = this.tipoGrafico === 'line';

        const datasets = [];

        if (this.esComparativo) {
            for (const serie of this.seriesComparativas) {
                datasets.push({
                    label: serie.nombre,
                    data: this.filas.map(f => f.series[serie.clave] ?? 0),
                    borderColor: serie.color,
                    backgroundColor: lineal ? `${serie.color}14` : serie.color,
                    borderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    tension: 0,
                    fill: lineal
                });
            }
        } else if (this.mostrarPEN) {

            datasets.push({

                label: `${this.nombreMetrica} PEN`,

                data: this.filas.map(f => f.pen),

                borderColor: '#C8102E',

                backgroundColor: lineal

                    ? 'rgba(200,16,46,0.08)'

                    : '#C8102E',

                borderWidth: 2,

                pointRadius: 3,

                pointHoverRadius: 6,

                tension: 0,

                fill: lineal

            });

        }

        if (this.mostrarUSD) {

            datasets.push({

                label: `${this.nombreMetrica} USD`,

                data: this.filas.map(f => f.usd),

                borderColor: '#252525',

                backgroundColor: lineal

                    ? 'rgba(37,37,37,0.07)'

                    : '#252525',

                borderWidth: 2,

                pointRadius: 3,

                pointHoverRadius: 6,

                tension: 0,

                fill: lineal

            });

        }

        if (!this.esImporte && !this.esComparativo) {

            datasets.push({

                label: this.nombreMetrica,

                data: this.filas.map(f => f.cantidad),

                borderColor: '#C8102E',

                backgroundColor: lineal

                    ? 'rgba(200,16,46,0.08)'

                    : '#C8102E',

                borderWidth: 2,

                pointRadius: 3,

                pointHoverRadius: 6,

                tension: 0,

                fill: lineal

            });

        }


        this.chart = new Chart(

            this.canvas.nativeElement,

            {

                type: this.tipoGrafico,

                data: {

                    labels: this.filas.map(f => f.periodo),

                    datasets

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    animation: false,

                    interaction: {

                        intersect: false,

                        mode: 'index'

                    },

                    layout: {

                        padding: 15

                    },

                    plugins: {

                        legend: {

                            position: 'bottom',

                            labels: {

                                usePointStyle: true,

                                padding: 20,

                                font: {

                                    family: 'Questrial',

                                    size: 12

                                }

                            }

                        },

                        tooltip: {

                            backgroundColor: '#252525',

                            padding: 12,

                            callbacks: {

                                label: contexto => {

                                    const etiqueta =

                                        contexto.dataset.label || '';

                                    const valor =

                                        Number(contexto.parsed.y);

                                    if (!this.esImporte) {

                                        return `${etiqueta}: ${valor}`;

                                    }

                                    const moneda =

                                        etiqueta.endsWith('USD')

                                            ? 'USD'

                                            : 'PEN';

                                    return `${etiqueta}: ${formatoImporte(valor, moneda)}`;

                                }

                            }

                        }

                    },

                    scales: {

                        x: {

                            grid: {

                                display: false

                            },

                            ticks: {

                                maxTicksLimit: 12,

                                font: {

                                    family: 'Questrial'

                                }

                            }

                        },

                        y: {

                            beginAtZero: true,

                            grid: {

                                color: '#EEEEEE'

                            },

                            ticks: {

                                precision: this.esImporte

                                    ? undefined

                                    : 0,

                                font: {

                                    family: 'Questrial'

                                }

                            }

                        }

                    }

                },

                plugins: [

                    {

                        id: 'fondoBlanco',

                        beforeDraw: chart => {

                            const ctx = chart.ctx;

                            ctx.save();

                            ctx.globalCompositeOperation =

                                'destination-over';

                            ctx.fillStyle = '#FFFFFF';

                            ctx.fillRect(

                                0,

                                0,

                                chart.width,

                                chart.height

                            );

                            ctx.restore();

                        }

                    }

                ]

            }

        );

    }


    // ==========================================
    // EXPORTAR GRAFICO PNG
    // ==========================================

    descargarPNG(): void {

        if (!this.chart) return;

        saveAs(

            this.chart.toBase64Image(),

            `CHARATEC_GRAFICO_${fechaActualPeru()}.png`

        );

    }


// ==========================================
// EXPORTAR GRAFICO PDF - DISEÑO CHARATEC
// ==========================================

async descargarPDF(): Promise<void> {

    if (!this.chart || !this.resultado) return;

    const resultado = this.resultado;
    const metrica = this.nombreMetrica;
    const agrupacion = this.agrupacion;
    const criterioFechaPDF = this.nombreCriterioFecha;
    const generado = fechaActualPeru();

    const imagen = this.chart.toBase64Image();

    const canvas = this.canvas.nativeElement;

    if (!canvas.width || !canvas.height) return;

    const proporcion = canvas.width / canvas.height;

    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    });

    const ancho = pdf.internal.pageSize.getWidth();
    const alto = pdf.internal.pageSize.getHeight();

    const margen = 12;
    const derecha = ancho - margen;
    const anchoUtil = ancho - margen * 2;

    // ==========================================
    // FRANJA NEGRA SUPERIOR
    // ==========================================

    pdf.setFillColor(37, 37, 37);

    pdf.rect(0, 0, ancho, 1, 'F');


    // ==========================================
    // LOGOTIPO CHARATEC
    // ==========================================

    try {

        const logo = new Image();

        logo.src = '/logo_charatec.png';

        await logo.decode();

        const escala = Math.min(
            35 / logo.naturalWidth,
            35 / logo.naturalHeight
        );

        pdf.addImage(
            logo,
            'PNG',
            margen,
            10,
            logo.naturalWidth * escala,
            logo.naturalHeight * escala
        );

    } catch {

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(22);
        pdf.setTextColor(37, 37, 37);

        pdf.text('CHARATEC', margen, 25);

    }


    // ==========================================
    // TITULO DEL DOCUMENTO
    // ==========================================

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(200, 16, 46);

    pdf.text(
        'REPORTE ESTADÍSTICO',
        derecha,
        17,
        { align: 'right' }
    );

    pdf.setFontSize(12);
    pdf.setTextColor(37, 37, 37);

    pdf.text(
        'Gráficos y estadísticas',
        derecha,
        25,
        { align: 'right' }
    );

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(105, 105, 105);

    pdf.text(
        `Generado: ${formatoFechaReporte(generado)}`,
        derecha,
        32,
        { align: 'right' }
    );


    // ==========================================
    // ENCABEZADOS DE INFORMACION
    // ==========================================

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(37, 37, 37);

    pdf.text('CHARATEC', margen, 52);

    pdf.text(
        'PERIODO DEL REPORTE',
        derecha,
        52,
        { align: 'right' }
    );


    // ==========================================
    // INFORMACION IZQUIERDA
    // ==========================================

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(105, 105, 105);

    pdf.text(
        `Métrica: ${metrica}`,
        margen,
        58
    );

    pdf.text(
        `Módulo: ${resultado.modulo === 'PEDIDOS'
            ? 'MARKETPLACE'
            : resultado.modulo}`,
        margen,
        63
    );

    pdf.text(
        resultado.modulo === 'PEDIDOS'
            ? `Plataforma: ${
                resultado.filtros.canal === 'RIPLEY'
                    ? 'RIPLEY PE'
                    : resultado.filtros.canal || 'TODOS'
            }`
            : `Canal: ${resultado.filtros.canal || 'TODOS'}`,
        margen,
        68
    );

    pdf.text(
        resultado.modulo === 'PEDIDOS'
            ? `Empresa: ${resultado.filtros.empresa || 'TODAS'}`
            : `Tipo: ${resultado.filtros.tipo || 'TODOS'}`,
        margen,
        73
    );


    // ==========================================
    // INFORMACION DERECHA
    // ==========================================

    pdf.text(
        `Desde: ${
            resultado.rango.desde
                ? formatoFechaReporte(resultado.rango.desde)
                : 'Sin límite'
        }`,
        derecha,
        58,
        { align: 'right' }
    );

    pdf.text(
        `Hasta: ${
            resultado.rango.hasta
                ? formatoFechaReporte(resultado.rango.hasta)
                : 'Sin límite'
        }`,
        derecha,
        63,
        { align: 'right' }
    );

    pdf.text(
        `Agrupación: ${
            agrupacion === 'DIA'
                ? 'Por día'
                : agrupacion === 'SEMANA'
                    ? 'Por semana'
                    : 'Por mes'
        }`,
        derecha,
        68,
        { align: 'right' }
    );

    if (resultado.modulo === 'PEDIDOS') {

        pdf.text(
            `Estado: ${resultado.filtros.estado || 'TODOS'}`,
            derecha,
            73,
            { align: 'right' }
        );

    } else if (resultado.modulo === 'VENTAS' || resultado.modulo === 'ABONOS') {

        pdf.text(
            `Filtrar por fecha: ${criterioFechaPDF}`,
            derecha,
            73,
            { align: 'right' }
        );

    }


    // ==========================================
    // CABECERA NEGRA DEL GRAFICO
    // ==========================================

    pdf.setFillColor(37, 37, 37);

    pdf.rect(
        margen,
        82,
        anchoUtil,
        9,
        'F'
    );

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(255, 255, 255);

    pdf.text(
        resultado.modulo === 'PEDIDOS'
            ? 'EVOLUCIÓN DE PEDIDOS'
            : 'EVOLUCIÓN COMERCIAL',
        margen + 4,
        88
    );


    // ==========================================
    // IMAGEN DEL GRAFICO
    // ==========================================

    const altoGrafico = Math.min(
        90,
        (anchoUtil - 4) / proporcion
    );

    const anchoGrafico = altoGrafico * proporcion;

    pdf.addImage(
        imagen,
        'PNG',
        (ancho - anchoGrafico) / 2,
        96,
        anchoGrafico,
        altoGrafico
    );


    // ==========================================
    // PIE DE PAGINA
    // ==========================================

    pdf.setDrawColor(215, 215, 215);

    pdf.line(
        margen,
        alto - 15,
        derecha,
        alto - 15
    );

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(105, 105, 105);

    pdf.text(
        'Documento confidencial de uso administrativo interno.',
        margen,
        alto - 8
    );

    pdf.text(
        '1/1',
        derecha,
        alto - 8,
        { align: 'right' }
    );


    pdf.save(
        `CHARATEC_ESTADISTICAS_${generado}.pdf`
    );

}

}
