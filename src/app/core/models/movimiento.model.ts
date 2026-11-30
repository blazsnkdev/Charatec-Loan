
export const EMISORES = [
    'CHARATEC',
    'CORPORACION CHARATEC E.I.R.L.'
];

export const RECEPTORES = [
    'GORANTEX',
    'YUYATEC',
    'CORPORACION YAGUNO',
    'MAKINON'
];

export const TIPOS = [
    'PASE',
    'PRESTAMO',
    'VENTA'
];

export type Firma = number[][][];

export interface Item {
    nombre: string;
    cantidad: number;
    series: string[];
    precio: number;
}

export interface MovimientoInput {
    tipo: string;
    emisor: string;
    receptor: string;
    responsable: string;
    observaciones: string;
    items: Item[];
    firma_entrega: Firma;
}

export interface Movimiento extends MovimientoInput {
    id: string;
    numero: number;
    creado_at: string;
    recibido_at: string | null;
    recibido_por: string | null;
    firma_recepcion: Firma | null;
    observacion_recepcion: string | null;
    token?: string;
    vence_at: string;

    incluye_igv: boolean;
}

export const total = (m: MovimientoInput) =>
    m.items.reduce(
        (s, i) => s + Math.round(i.precio * 100) * i.cantidad,
        0
    ) / 100;

export const fecha = (s: string | null) =>
    s
        ? new Date(s).toLocaleString('es-PE', {
            timeZone: 'America/Lima'
        })
        : '—';

export const moneda = (n: number) =>
    new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(n);
