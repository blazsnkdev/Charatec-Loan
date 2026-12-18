
import {
    Venta,
    VentaAbono,
    VentaItem
} from './venta.model';

import {
    Movimiento
} from './movimiento.model';

import { PedidoMarketplace } from './marketplace.model';


// ==========================================
// CONFIGURACION DE MODULOS
// ==========================================

export const MODULOS_REPORTE = [
    { valor: 'VENTAS', nombre: 'Ventas y separaciones' },
    { valor: 'MOVIMIENTOS', nombre: 'Movimientos' },
    { valor: 'PEDIDOS', nombre: 'Marketplace' }
] as const;


export const PERIODOS_REPORTE = [
    { valor: 'HOY', nombre: 'Hoy' },
    { valor: 'SEMANA', nombre: 'Esta semana' },
    { valor: 'MES', nombre: 'Este mes' },
    { valor: 'MES_ESPECIFICO', nombre: 'Mes específico' },
    { valor: 'ANIO', nombre: 'Este año' },
    { valor: 'PERSONALIZADO', nombre: 'Rango de fechas' },
    { valor: 'TODOS', nombre: 'Todos los registros' }
] as const;


export const MESES = [
    { valor: 1, nombre: 'Enero' },
    { valor: 2, nombre: 'Febrero' },
    { valor: 3, nombre: 'Marzo' },
    { valor: 4, nombre: 'Abril' },
    { valor: 5, nombre: 'Mayo' },
    { valor: 6, nombre: 'Junio' },
    { valor: 7, nombre: 'Julio' },
    { valor: 8, nombre: 'Agosto' },
    { valor: 9, nombre: 'Septiembre' },
    { valor: 10, nombre: 'Octubre' },
    { valor: 11, nombre: 'Noviembre' },
    { valor: 12, nombre: 'Diciembre' }
] as const;


// ==========================================
// TIPOS DE DATOS
// ==========================================

export type ModuloReporte =
    typeof MODULOS_REPORTE[number]['valor'] | 'ABONOS';

export type PeriodoReporte =
    typeof PERIODOS_REPORTE[number]['valor'];

export type TipoGrafico =
    'line' | 'bar';

export type AgrupacionGrafico =
    'DIA' | 'SEMANA' | 'MES';

export type MonedaReporte =
    'PEN' | 'USD';

export type MetricaGrafico =
    'IMPORTE' |
    'OPERACIONES' |
    'UNIDADES' |
    'ABONOS';

export type FormatoExportacion =
    'EXCEL' | 'CSV' | 'JSON';

// ==========================================
// MODALIDADES DEL REPORTE
// ==========================================

export const MODALIDADES_REPORTE = [

    {
        valor: 'OPERACIONES',
        nombre: 'Operaciones comerciales'
    },

    {
        valor: 'UNIDADES',
        nombre: 'Unidades registradas'
    }

] as const;

export type ModalidadReporte =
    typeof MODALIDADES_REPORTE[number]['valor'];

    // ==========================================
// CRITERIOS DE FECHA DEL REPORTE
// ==========================================

export const CRITERIOS_FECHA_REPORTE = [

    { valor: 'VENTA', nombre: 'Fecha de venta' },

    { valor: 'COMPRA', nombre: 'Fecha de compra' },

    { valor: 'ENVIO', nombre: 'Fecha de envío' },

    { valor: 'DESPACHO', nombre: 'Fecha límite de despacho' },

    { valor: 'ENTREGA', nombre: 'Fecha de entrega' },

    { valor: 'FACTURACION', nombre: 'Fecha de facturación' }

] as const;

// Criterios del gráfico de ventas: los reportes conservan su lista anterior.
export const CRITERIOS_FECHA_GRAFICO_VENTAS = [
    { valor: 'VENTA', nombre: 'Fecha de venta' },
    { valor: 'PROGRAMADA', nombre: 'Fecha de entrega límite' },
    { valor: 'ENTREGA', nombre: 'Fecha de entrega real' },
    { valor: 'ACTUALIZACION', nombre: 'Última actualización' }
] as const;

export type CriterioFechaReporte =
    typeof CRITERIOS_FECHA_REPORTE[number]['valor'] |
    typeof CRITERIOS_FECHA_GRAFICO_VENTAS[number]['valor'];

// Una sola correspondencia para consultar y agrupar ventas.
export function columnaFechaVentaReporte(criterio?: CriterioFechaReporte):
    'fecha_venta' | 'fecha_entrega' | 'fecha_entregado' | 'actualizado_at' {
    switch (criterio) {
        case 'PROGRAMADA': return 'fecha_entrega';
        case 'ENTREGA': return 'fecha_entregado';
        case 'ACTUALIZACION': return 'actualizado_at';
        default: return 'fecha_venta';
    }
}

// ==========================================
// METRICAS DE GRAFICOS
// ==========================================

export const METRICAS_GRAFICO = [
    { valor: 'IMPORTE', nombre: 'Importe comercial' },
    { valor: 'OPERACIONES', nombre: 'Cantidad de operaciones' },
    { valor: 'UNIDADES', nombre: 'Unidades registradas' },
    { valor: 'ABONOS', nombre: 'Pagos registrados' }
] as const;


// ==========================================
// FILTROS DE REPORTES
// ==========================================

export interface FiltrosReporte {

    modulo: ModuloReporte;

    periodo: PeriodoReporte;
    modalidad?: ModalidadReporte;
criterioFecha?: CriterioFechaReporte;
    tipo: string;

    canal: string;

    estado: string;

    desde: string;

    hasta: string;

    mes: number;

    anio: number;

    moneda: MonedaReporte | '';

    empresa?: string;

    receptor?: string;

}


// ==========================================
// RANGO DE FECHAS
// ==========================================

export interface RangoFechas {

    desde: string;

    hasta: string;

}


// ==========================================
// MOVIMIENTO PARA REPORTES
// ==========================================

export type MovimientoReporte = Movimiento;


// ==========================================
// ABONO PARA REPORTES
// ==========================================

export interface AbonoReporte extends VentaAbono {

    numero_venta: number;

    canal: string;

    cliente: string;

    tipo: string;

}


// ==========================================
// PRODUCTOS PARA EXPORTACION
// ==========================================

export interface ProductoReporte extends VentaItem {

    numero_venta: number;

    fecha_venta: string;

    canal: string;

}
// ==========================================
// REPORTE POR UNIDAD DE PRODUCTO
// ==========================================

export interface UnidadReporte {

    id: string;

    correlativo: number;

    numero_operacion: string;

    canal: string;

    empresa: string;

    tipo: string;

    sku: string;

    articulo: string;

    serie: string;

    unidad: number;

    cantidad: 1;

    fecha_venta: string | null;

    fecha_envio: string | null;
fecha_envio_prometido?: string | null;

fecha_facturacion?: string | null;
    fecha_entrega: string | null;

    cliente: string;

    responsable: string;

    estado: string;

    estado_pago: string;

    precio_unitario: number | null;

}

// ==========================================
// RESULTADO DE REPORTES
// ==========================================

export interface ResultadoReporte {

    modulo: ModuloReporte;

    filtros: FiltrosReporte;

    rango: RangoFechas;

    ventas: Venta[];

    movimientos: MovimientoReporte[];

    abonos: AbonoReporte[];

    pedidos?: PedidoMarketplace[];
    unidades?: UnidadReporte[];

    cantidad: number;

    generado_at: string;

}


// ==========================================
// CONFIGURACION DE GRAFICOS
// ==========================================

export interface ConfiguracionGrafico {

    filtros: FiltrosReporte;

    metrica: MetricaGrafico;

    tipo: TipoGrafico;

    agrupacion: AgrupacionGrafico;

}


// ==========================================
// DATOS DEL GRAFICO
// ==========================================

export interface PuntoGrafico {

    etiqueta: string;

    valor: number;

}


export interface SerieGrafico {

    nombre: string;

    moneda?: MonedaReporte;

    puntos: PuntoGrafico[];

}


// ==========================================
// EXPORTACION GENERAL
// ==========================================

export interface OpcionesExportacion {

    ventas: boolean;

    productos: boolean;

    abonos: boolean;

    movimientos: boolean;

    equipos: boolean;

    clientes: boolean;

    formato: FormatoExportacion;

}


export interface DataGeneral {

    ventas: Venta[];

    productos: ProductoReporte[];

    abonos: AbonoReporte[];

    movimientos: MovimientoReporte[];

    generado_at: string;

}


// ==========================================
// FECHA ACTUAL EN PERU
// ==========================================

export function fechaActualPeru(): string {

    const partes = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'America/Lima',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }
    ).formatToParts(new Date());

    const obtener = (tipo: string) =>
        partes.find(p => p.type === tipo)?.value;

    return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;

}


// ==========================================
// SUMAR DIAS CALENDARIO
// ==========================================

export function sumarDias(
    fecha: string,
    dias: number
): string {

    const d = new Date(
        `${fecha}T00:00:00Z`
    );

    d.setUTCDate(
        d.getUTCDate() + dias
    );

    return d.toISOString().slice(0, 10);

}


// ==========================================
// PRIMER DIA DEL MES
// ==========================================

export function inicioMes(
    anio: number,
    mes: number
): string {

    return `${anio}-${String(mes).padStart(2, '0')}-01`;

}


// ==========================================
// ULTIMO DIA DEL MES
// ==========================================

export function finMes(
    anio: number,
    mes: number
): string {

    return new Date(
        Date.UTC(anio, mes, 0)
    ).toISOString().slice(0, 10);

}


// ==========================================
// CALCULAR RANGO SEGUN PERIODO
// ==========================================

export function obtenerRango(
    filtros: FiltrosReporte
): RangoFechas {

    const hoy = fechaActualPeru();

    const [anio, mes] =
        hoy.split('-').map(Number);

    switch (filtros.periodo) {

        case 'HOY':

            return {
                desde: hoy,
                hasta: hoy
            };


        case 'SEMANA': {

            const fecha = new Date(
                `${hoy}T00:00:00Z`
            );

            const dia = fecha.getUTCDay();

            const diferencia =
                dia === 0 ? 6 : dia - 1;

            const lunes = sumarDias(
                hoy,
                -diferencia
            );

            return {
                desde: lunes,
                hasta: sumarDias(lunes, 6)
            };

        }


        case 'MES':

            return {
                desde: inicioMes(anio, mes),
                hasta: finMes(anio, mes)
            };


        case 'MES_ESPECIFICO':

            return {
                desde: inicioMes(
                    filtros.anio,
                    filtros.mes
                ),
                hasta: finMes(
                    filtros.anio,
                    filtros.mes
                )
            };


        case 'ANIO':

            return {
                desde: `${anio}-01-01`,
                hasta: `${anio}-12-31`
            };


        case 'PERSONALIZADO':

            return {
                desde: filtros.desde,
                hasta: filtros.hasta
            };


        case 'TODOS':

            return {
                desde: '',
                hasta: ''
            };

    }

}


// ==========================================
// FILTROS INICIALES
// ==========================================

export function filtrosIniciales(): FiltrosReporte {

    const hoy = fechaActualPeru();

    const [anio, mes] =
        hoy.split('-').map(Number);

    return {

        modulo: 'VENTAS',

        periodo: 'MES',
        modalidad: 'OPERACIONES',
        criterioFecha: 'VENTA',
        tipo: '',

        canal: '',

        estado: '',

        desde: inicioMes(anio, mes),

        hasta: finMes(anio, mes),

        mes: mes,

        anio: anio,

        moneda: '',

        empresa: '',

        receptor: ''

    };

}


// ==========================================
// FORMATO DE IMPORTE
// ==========================================

export function formatoImporte(
    importe: number,
    moneda: MonedaReporte = 'PEN'
): string {

    const simbolo =
        moneda === 'USD' ? 'US$' : 'S/';

    return `${simbolo} ${new Intl.NumberFormat(
        'en-US',
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    ).format(importe)}`;

}


// ==========================================
// FORMATO DE FECHA
// ==========================================

export function formatoFechaReporte(
    valor: string | null
): string {

    if (!valor) return '—';

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

        const [anio, mes, dia] =
            valor.split('-');

        return `${dia}/${mes}/${anio}`;

    }

    return new Date(valor).toLocaleString(
        'es-PE',
        {
            timeZone: 'America/Lima'
        }
    );

}

export const CANALES_REPORTE_VENTAS = ['TIKTOK', 'PAGINA WEB'] as const;
export const PLATAFORMAS_REPORTE = ['SAGA FALABELLA', 'MERCADO LIBRE', 'RIPLEY'] as const;
export const RECEPTORES_REPORTE = [
    'GORANTEX',
    'YUYATEC',
    'CORPORACIÓN YAGUNO',
    'MAQUINON'
] as const;
