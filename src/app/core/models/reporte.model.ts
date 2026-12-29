
import {
    Venta,
    VentaAbono,
    VentaItem,
    totalAbonado,
    saldoVenta
} from './venta.model';

import {
    Movimiento,
    total as totalMovimiento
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
    typeof MODULOS_REPORTE[number]['valor'] | 'ABONOS' | 'TODOS';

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

    // Solo aplica a unidades de movimientos.
    moneda?: MonedaReporte;

}

// ==========================================
// MOVIMIENTOS POR UNIDAD: fuente común
// ==========================================

export const COLUMNAS_UNIDADES_MOVIMIENTO = [
    'N.º movimiento', 'Fecha de registro', 'Tipo', 'Emisor',
    'Receptor', 'Responsable', 'Artículo', 'Serie', 'Cantidad',
    'Moneda', 'Precio unitario', 'Fecha de recepción', 'Estado'
] as const;

export function valoresUnidadMovimiento(u: UnidadReporte): (string | number)[] {
    return [
        u.numero_operacion, formatoFechaReporte(u.fecha_venta), u.tipo,
        u.empresa, u.cliente, u.responsable, u.articulo, u.serie || '—',
        u.cantidad, u.moneda || 'USD', u.precio_unitario ?? '—',
        formatoFechaReporte(u.fecha_entrega), u.estado
    ];
}

export function totalesUnidadesMovimiento(unidades: UnidadReporte[]) {
    return (['PEN', 'USD'] as const)
        .filter(moneda => unidades.some(u => (u.moneda || 'USD') === moneda))
        .map(moneda => ({
            moneda,
            importe: unidades
                .filter(u => (u.moneda || 'USD') === moneda)
                .reduce((suma, u) => suma + Math.round(Number(u.precio_unitario ?? 0) * 100), 0) / 100
        }));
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

// ==========================================
// REPORTE CONSOLIDADO: fuente común para vista, Excel y PDF
// ==========================================

export type OrigenConsolidado = 'VENTA' | 'SEPARACION' | 'MARKETPLACE' | 'MOVIMIENTO';
export type MonedaConsolidado = MonedaReporte | 'SIN MONEDA';

export interface OperacionConsolidada {

    id: string;
    origen: OrigenConsolidado;
    numero: string;
    canal: string;

    articulo: string;
    contraparte: string;

    tipo: string;
    fechaOperacion: string | null;
    fechaReal: string | null;
    estado: string;
    unidades: number;
    moneda: MonedaConsolidado;
    importe: number | null;
    abonado: number | null;
    saldo: number | null;
    clavePedido?: string;

}
export const COLUMNAS_CONSOLIDADO = [

    'Módulo',
    'N.º operación',
    'Canal / emisor',
    'Artículo',
    'Cliente / receptor',
    'Tipo',
    'Fecha de operación',
    'Fecha real',
    'Estado',
    'Unidades',
    'Moneda',
    'Importe',
    'Abonado',
    'Saldo'

];

export function criterioConsolidado(criterio?: CriterioFechaReporte): string {
    return criterio === 'ENTREGA' ? 'Fecha de entrega / recepción real' : 'Fecha de venta / compra / registro';
}

const monedaConsolidada = (valor?: string | null): MonedaConsolidado =>
    valor === 'PEN' || valor === 'USD' ? valor : 'SIN MONEDA';
function articulosConsolidado(

    items?: readonly {
        nombre?: string | null;
        cantidad?: number | string | null;
    }[] | null

): string {

    return (items || [])

        .filter(i => i.nombre?.trim())

        .map(i => {

            const cantidad = Number(i.cantidad ?? 0);

            return cantidad > 1

                ? `${i.nombre} (x${cantidad})`

                : String(i.nombre);

        })

        .join(' | ') || '—';

}
export function operacionesConsolidadas(

    reporte: ResultadoReporte

): OperacionConsolidada[] {


    // ======================================
    // VENTAS Y SEPARACIONES
    // ======================================

    const ventas: OperacionConsolidada[] =

        reporte.ventas.map(v => ({

            id: 'V:' + v.id,

            origen: v.tipo === 'SEPARACION'
                ? 'SEPARACION'
                : 'VENTA',

            numero: String(v.numero).padStart(6, '0'),

            canal: v.canal,

            articulo: articulosConsolidado(v.items),

            contraparte: [v.nombres, v.apellidos]
                .filter(Boolean)
                .join(' '),

            tipo: v.tipo,

            fechaOperacion: v.fecha_venta,

            fechaReal: v.fecha_entregado || null,

            estado: v.estado_entrega,

            unidades: (v.items || []).reduce(
                (s, i) => s + Number(i.cantidad),
                0
            ),

            moneda: monedaConsolidada(
                (v as Venta & {
                    moneda?: string | null
                }).moneda
            ),

            importe: Number(v.total),

            abonado: totalAbonado(v),

            saldo: v.estado_entrega === 'CANCELADO'
                ? null
                : saldoVenta(v)

        }));


    // ======================================
    // MOVIMIENTOS
    // ======================================

    const movimientos: OperacionConsolidada[] =

        reporte.movimientos.map(m => ({

            id: 'M:' + m.id,

            origen: 'MOVIMIENTO',

            numero: String(m.numero).padStart(6, '0'),

            canal: m.emisor,

            articulo: articulosConsolidado(m.items),

            contraparte: m.receptor,

            tipo: m.tipo,

            fechaOperacion: m.creado_at,

            fechaReal: m.recibido_at || null,

            estado: m.recibido_at
                ? 'RECIBIDO'
                : 'PENDIENTE',

            unidades: (m.items || []).reduce(
                (s, i) => s + Number(i.cantidad),
                0
            ),

            moneda: monedaConsolidada(m.moneda),

            importe: totalMovimiento({
                items: m.items || []
            }),

            abonado: null,

            saldo: null

        }));


    // ======================================
    // MARKETPLACE
    // ======================================

    const pedidos: OperacionConsolidada[] =

        (reporte.pedidos || []).map(p => ({

            id: 'P:' + p.id,

            origen: 'MARKETPLACE',

            numero: p.numero_pedido,

            canal: p.canal + ' / ' + p.empresa,

            articulo: p.articulo || '—',

            contraparte: p.cliente_nombre || '—',

            tipo: 'PEDIDO',

            fechaOperacion: p.fecha_compra || null,

            fechaReal: p.fecha_entrega || null,

            estado: p.estado,

            unidades: Number(p.cantidad),

            moneda: 'PEN',

            importe: p.precio_unitario == null

                ? null

                : Number(p.precio_unitario)
                    * Number(p.cantidad),

            abonado: null,

            saldo: null,

            clavePedido: JSON.stringify([
                p.empresa,
                p.canal,
                p.numero_pedido || p.id
            ])

        }));


    // ======================================
    // ORDENAR POR FECHA
    // ======================================

    const fechaOrden = (r: OperacionConsolidada) => {

        const fecha =
            reporte.filtros.criterioFecha === 'ENTREGA'

                ? r.fechaReal

                : r.fechaOperacion;

        if (!fecha) return -Infinity;

        return Date.parse(

            /^\d{4}-\d{2}-\d{2}$/.test(fecha)

                ? fecha + 'T00:00:00-05:00'

                : fecha

        );

    };


    return [...ventas, ...movimientos, ...pedidos]

        .sort((a, b) =>

            (fechaOrden(b) - fechaOrden(a))

            || a.id.localeCompare(b.id)

        );

}
export function valoresConsolidado(

    r: OperacionConsolidada

): (string | number | null)[] {

    return [

        r.origen,

        r.numero,

        r.canal,

        r.articulo || '—',

        r.contraparte || '—',

        r.tipo,

        formatoFechaReporte(r.fechaOperacion),

        formatoFechaReporte(r.fechaReal),

        r.estado,

        r.unidades,

        r.moneda,

        r.importe,

        r.abonado,

        r.saldo

    ];

}

export interface IndicadorConsolidado {
    etiqueta: string;
    valor: number;
    moneda?: MonedaConsolidado;
}

export function resumenConsolidado(reporte: ResultadoReporte): IndicadorConsolidado[] {
    const filas = operacionesConsolidadas(reporte);
    const ventas = filas.filter(r => r.origen === 'VENTA');
    const separaciones = filas.filter(r => r.origen === 'SEPARACION');
    const pedidos = filas.filter(r => r.origen === 'MARKETPLACE');
    const movimientos = filas.filter(r => r.origen === 'MOVIMIENTO');
    const pedidosUnicos = new Set(pedidos.map(p => p.clavePedido)).size;
    const activas = filas.filter(r => r.estado !== 'CANCELADO');
    const comerciales = activas.filter(r => r.origen !== 'MOVIMIENTO');
    const directas = comerciales.filter(r => r.origen !== 'MARKETPLACE');
    const sumar = (rs: OperacionConsolidada[], campo: 'importe' | 'abonado' | 'saldo') =>
        rs.reduce((s, r) => s + Math.round(Number(r[campo] || 0) * 100), 0) / 100;
    const indicadores: IndicadorConsolidado[] = [
        { etiqueta: 'Ventas', valor: ventas.length },
        { etiqueta: 'Separaciones', valor: separaciones.length },
        { etiqueta: 'Pedidos únicos Marketplace', valor: pedidosUnicos },
        { etiqueta: 'Movimientos', valor: movimientos.length },
        { etiqueta: 'Total de operaciones', valor: ventas.length + separaciones.length + pedidosUnicos + movimientos.length },
        { etiqueta: 'Líneas Marketplace', valor: pedidos.length },
        { etiqueta: 'Unidades comerciales no canceladas', valor: comerciales.reduce((s,r) => s + r.unidades, 0) },
        { etiqueta: 'Unidades en movimientos', valor: movimientos.reduce((s,r) => s + r.unidades, 0) },
        { etiqueta: 'Líneas activas sin precio', valor: comerciales.filter(r => r.importe == null).length },
    ];
    for (const moneda of ['PEN', 'USD', 'SIN MONEDA'] as const) {
        const c = comerciales.filter(r => r.moneda === moneda);
        const d = directas.filter(r => r.moneda === moneda);
        const mov = movimientos.filter(r => r.moneda === moneda);
        if (c.length || moneda === 'PEN') {
            indicadores.push({ etiqueta: 'Importe comercial conocido', valor: sumar(c, 'importe'), moneda });
        }
        if (d.length || moneda === 'PEN') {
            indicadores.push({ etiqueta: 'Abonos directos acumulados', valor: sumar(d, 'abonado'), moneda });
            indicadores.push({ etiqueta: 'Saldo directo pendiente', valor: sumar(d, 'saldo'), moneda });
        }
        if (mov.length || moneda !== 'SIN MONEDA') {
            indicadores.push({ etiqueta: 'Valor de movimientos', valor: sumar(mov, 'importe'), moneda });
        }
    }
    return indicadores;
}

export function textoIndicadorConsolidado(i: IndicadorConsolidado): string {
    return i.moneda === 'SIN MONEDA' ? i.valor.toFixed(2) + ' (sin moneda)' :
        i.moneda ? formatoImporte(i.valor, i.moneda) : String(i.valor);
}
