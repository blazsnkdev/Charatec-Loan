
export const EMISORES = [
    'CHARATEC',
    'CORPORACION CHARATEC'
];

export const RECEPTORES = [
    'GORANTEX',
    'YUYATEC',
    'CORPORACIÓN YAGUNO',
    'MAQUINON'
];

export const TIPOS = [
    'PASE',
    'PRESTAMO',
    'VENTA'
];


// ==========================================
// MONEDAS
// ==========================================

export type Moneda = 'USD' | 'PEN';

export const MONEDAS = [
    {
        valor: 'USD',
        nombre: 'DÓLARES (USD)'
    },
    {
        valor: 'PEN',
        nombre: 'SOLES (PEN)'
    }
] as const;


// ==========================================
// FIRMA
// ==========================================

export type Firma = number[][][];


// ==========================================
// PRODUCTOS
// ==========================================

export interface Item {

    nombre: string;

    cantidad: number;

    series: string[];

    precio: number;

}


// ==========================================
// REGISTRO DE MOVIMIENTO
// ==========================================

export interface MovimientoInput {

    tipo: string;

    emisor: string;

    receptor: string;

    responsable: string;

    observaciones: string;

    items: Item[];

    firma_entrega: Firma;

    moneda: Moneda;

    incluye_igv: boolean;

}

export type EstadoPago =
    'PENDIENTE' |
    'PAGADO' |
    'NO APLICA';

export type FiltroEstadoPago =
    '' |
    EstadoPago;
// ==========================================
// MOVIMIENTO REGISTRADO
// ==========================================

export interface Movimiento
    extends Omit<MovimientoInput, 'moneda'> {

    id: string;

    numero: number;

    creado_at: string;

    recibido_at: string | null;

    recibido_por: string | null;

    firma_recepcion: Firma | null;

    observacion_recepcion: string | null;

    token?: string;

    vence_at: string;

    moneda: Moneda | null;
    estado_pago?: EstadoPago;

fecha_pago?: string | null;

pagado_por?: string | null;

}


// ==========================================
// CALCULAR TOTAL
// ==========================================

export const total = (
    m: Pick<MovimientoInput, 'items'>
) =>

    m.items.reduce(

        (s, i) =>
            s + Math.round(i.precio * 100)
            * i.cantidad,

        0

    ) / 100;


// ==========================================
// FORMATO DE FECHA
// ==========================================

export const fecha = (s: string | null) =>

    s
        ? new Date(s).toLocaleString('es-PE', {
            timeZone: 'America/Lima'
        })
        : '—';


// ==========================================
// FORMATO MONETARIO
// ==========================================

export const moneda = (
    n: number,
    tipo: Moneda | null = null
): string => {

    const importe = new Intl.NumberFormat(
        'en-US',
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    ).format(n);

    if (tipo === 'PEN') {
        return `S/ ${importe}`;
    }

    if (tipo === 'USD') {
        return `$${importe}`;
    }

    return `${importe} (Sin moneda)`;

};
// ==========================================
// FILTROS DE MOVIMIENTOS
// ==========================================

export type EstadoMovimiento =
    '' | 'PENDIENTE' | 'RECIBIDO';

export interface FiltrosMovimiento {

    buscar: string;

    emisor: string;

    receptor: string;

    tipo: string;

    estado: EstadoMovimiento;

    estadoPago: FiltroEstadoPago;

    desde: string;

    hasta: string;

}

// ==========================================
// RESULTADO PAGINADO
// ==========================================

export interface ResultadoMovimientos {

    registros: Movimiento[];

    total: number;

}

export function filtrosInicialesMovimiento(): FiltrosMovimiento {

    return {

        buscar: '',

        emisor: '',

        receptor: '',

        tipo: '',

        estado: 'RECIBIDO',

        estadoPago: '',

        desde: '',

        hasta: ''

    };

}