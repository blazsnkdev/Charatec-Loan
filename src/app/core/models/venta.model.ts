export const CANALES_VENTA = [
    'SAGA FALABELLA',
    'MERCADO LIBRE',
    'RIPLEY',
    'TIKTOK',
    'PAGINA WEB'
] as const;

export const EMPRESAS_VENTA = [
    'CHARATEC - 964142745',
    'CORPORACION CHARATEC - 943771361'
] as const;

export const RESPONSABLES_TIKTOK = [
    'YONNIE'
] as const;

export const TIPOS_VENTA = [
    'VENTA',
    'SEPARACION'
] as const;

export const TIPOS_DOCUMENTO = [
    'DNI',
    'CE'
] as const;

export const MEDIOS_PAGO = [
    'YAPE',
    'PLIN',
    'TRANSFERENCIA',
    'EFECTIVO',
    'TARJETA',
    'MARKETPLACE'
] as const;
// ==========================================
// METODOS DE ENTREGA
// ==========================================

export const METODOS_ENTREGA = [

    'AGENCIA',

    'TIENDA',

    'DELIVERY'

] as const;


// ==========================================
// AGENCIAS DE ENVIO
// ==========================================

export const AGENCIAS_ENVIO = [

    'OLVA',

    'SHALOM',

    'EMTRASA',

    'MOVILBUS',

    'CAVASSA',

    'OTROS'

] as const;

// ==========================================
// TIPOS DE DATOS
// ==========================================

export type CanalVenta =
    typeof CANALES_VENTA[number];

export type TipoVenta =
    typeof TIPOS_VENTA[number];

export type TipoDocumento =
    typeof TIPOS_DOCUMENTO[number];

export type MedioPago =
    typeof MEDIOS_PAGO[number];

export type EstadoEntrega =
    'PENDIENTE' |
    'ENTREGADO' |
    'CANCELADO';

export type EstadoPago =
    'PENDIENTE' |
    'PARCIAL' |
    'PAGADO';
export type MetodoEntrega =
    typeof METODOS_ENTREGA[number];


export type AgenciaEnvio =
    typeof AGENCIAS_ENVIO[number];

// ==========================================
// PRODUCTOS
// ==========================================

export interface VentaItem {

    id?: string;
    venta_id?: string;
    posicion?: number;

    nombre: string;
    cantidad: number;
    precio: number;

    importe?: number;

}


// ==========================================
// ABONOS
// ==========================================

export interface VentaAbono {

    id: string;
    venta_id: string;

    monto: number;

    medio_pago: MedioPago;

    numero_operacion: string | null;

    creado_por: string;
    creado_at: string;

}


// ==========================================
// FORMULARIO DE REGISTRO
// ==========================================

export interface VentaInput {

    canal: CanalVenta;
    tipo: TipoVenta;

    responsable: string;
    numero_orden: string;
    canal_whatsapp: string;

    // CLIENTE

    nombres: string;
    apellidos: string;

    tipo_documento: TipoDocumento;
    documento: string;

    celular: string;
    correo: string;

    // FECHAS

    fecha_venta: string;
    fecha_entrega: string;

    // PRODUCTOS

    items: VentaItem[];

    // SEPARACION

    monto_separacion: number;
    medio_pago: MedioPago;
    numero_operacion: string;

    // OBSERVACIONES

    observaciones: string;
    // ==========================================
    // DATOS DE CIERRE DE VENTA DIRECTA
    // ==========================================

    metodo_entrega?: MetodoEntrega | '';

    agencia_envio?: AgenciaEnvio | '';

    agencia_otra?: string;

    observaciones_cierre?: string;

}


// ==========================================
// VENTA REGISTRADA
// ==========================================

export interface Venta {

    id: string;
    numero: number;

    canal: CanalVenta;
    tipo: TipoVenta;

    responsable: string;
    numero_orden: string | null;
    canal_whatsapp: string | null;

    nombres: string;
    apellidos: string;

    tipo_documento: TipoDocumento;
    documento: string;

    celular: string | null;
    correo: string | null;

    fecha_venta: string;
    fecha_entrega: string;
    fecha_entregado: string | null;

    total: number;

    moneda: 'PEN';
    incluye_igv: boolean;

    estado_entrega: EstadoEntrega;


    // ==========================================
    // DATOS DE CIERRE DE VENTA
    // ==========================================

    metodo_entrega?: MetodoEntrega | null;

    agencia_envio?: AgenciaEnvio | null;

    agencia_otra?: string | null;

    observaciones_cierre?: string | null;

    fecha_cierre?: string | null;

    cerrado_por?: string | null;


    // OBSERVACIONES GENERALES

    observaciones: string;

    creado_por: string;
    creado_at: string;

    items: VentaItem[];
    abonos: VentaAbono[];

}

// ==========================================
// FORMULARIO DE CIERRE DE VENTA
// ==========================================

export interface CierreVentaInput {

    metodo_entrega: MetodoEntrega | '';

    agencia_envio: AgenciaEnvio | '';

    agencia_otra: string;

    observaciones_cierre: string;

}
// ==========================================
// CALCULAR IMPORTE DEL PRODUCTO
// ==========================================

export const importeItem = (
    item: VentaItem
): number => {

    return Math.round(
        Number(item.precio || 0) * 100
    ) * Number(item.cantidad || 0) / 100;

};


// ==========================================
// CALCULAR TOTAL DE VENTA
// ==========================================

export const totalVenta = (
    items: VentaItem[]
): number => {

    return items.reduce(

        (suma, item) =>
            suma + Math.round(importeItem(item) * 100),

        0

    ) / 100;

};


// ==========================================
// CALCULAR TOTAL ABONADO
// ==========================================

export const totalAbonado = (
    venta: Venta
): number => {

    return (venta.abonos || []).reduce(

        (suma, abono) =>
            suma + Math.round(Number(abono.monto) * 100),

        0

    ) / 100;

};


// ==========================================
// CALCULAR SALDO PENDIENTE
// ==========================================

export const saldoVenta = (
    venta: Venta
): number => {

    return Math.max(

        0,

        Math.round(
            (Number(venta.total) - totalAbonado(venta)) * 100
        ) / 100

    );

};


// ==========================================
// ESTADO DEL PAGO
// ==========================================

export const estadoPago = (
    venta: Venta
): EstadoPago => {

    if (saldoVenta(venta) <= 0) {
        return 'PAGADO';
    }

    if (totalAbonado(venta) > 0) {
        return 'PARCIAL';
    }

    return 'PENDIENTE';

};


// ==========================================
// FORMATO SOLES
// ==========================================

export const soles = (
    monto: number
): string => {

    return 'S/ ' + new Intl.NumberFormat(

        'en-US',

        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }

    ).format(monto);

};


// ==========================================
// FECHA ACTUAL PERU
// ==========================================

export const hoyPeru = (): string => {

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

};


// ==========================================
// FORMATO DE FECHAS
// ==========================================

export const fechaVenta = (
    valor: string | null
): string => {

    if (!valor) return '—';

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

        const [anio, mes, dia] = valor.split('-');

        return `${dia}/${mes}/${anio}`;

    }

    return new Date(valor).toLocaleString(

        'es-PE',

        {
            timeZone: 'America/Lima'
        }

    );

};
