// ==========================================
// CANALES DEL CALENDARIO
// ==========================================

export const CANALES_CALENDARIO = [

    {
        valor: 'TIKTOK',
        nombre: 'TikTok',
        color: '#c8102e'
    },

    {
        valor: 'PAGINA WEB',
        nombre: 'Página Web',
        color: '#2563eb'
    },

    {
        valor: 'SAGA FALABELLA',
        nombre: 'Seller Falabella',
        color: '#589c20'
    },

    {
        valor: 'MERCADO LIBRE',
        nombre: 'Mercado Libre',
        color: '#b38a00'
    },

    {
        valor: 'RIPLEY',
        nombre: 'Ripley',
        color: '#8245b8'
    }

] as const;


// ==========================================
// TIPOS
// ==========================================

export type CanalCalendario =
    typeof CANALES_CALENDARIO[number]['valor'];

export type OrigenCalendario =
    'VENTAS' | 'MARKETPLACE';

export type EstadoCalendario =
    'PENDIENTE' |
    'ENVIADO' |
    'ENTREGADO' |
    'FACTURADO' |
    'CANCELADO';

export type EstadoPlazo =
    'VENCIDO' |
    'HOY' |
    'PROXIMO' |
    'COMPLETADO' |
    'CANCELADO' |
    'SIN_FECHA';


// ==========================================
// ARTICULOS
// ==========================================

export interface ArticuloCalendario {

    nombre: string;

    cantidad: number;

}


// ==========================================
// EVENTO DEL CALENDARIO
// ==========================================

export interface EventoCalendario {

    id: string;

    origen: OrigenCalendario;

    canal: CanalCalendario;

    empresa: string | null;

    numero: string;

    tipo: string;

    cliente: string;

    responsable: string;

    fechaInicio: string | null;

    fechaLimite: string | null;

    fechaEnvio: string | null;

    fechaReal: string | null;

    estado: EstadoCalendario;

    articulos: ArticuloCalendario[];

}


// ==========================================
// FILTROS
// ==========================================

export interface FiltrosCalendario {

    canales: CanalCalendario[];

    empresa: string;

    estado: string;

    buscar: string;

    mostrarCancelados: boolean;

}


// ==========================================
// FECHAS DE PERU
// ==========================================

export function fechaPeruCalendario(
    valor: string | null
): string | null {

    if (!valor) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

        return valor;

    }

    const fecha = new Date(valor);

    if (!Number.isFinite(fecha.getTime())) {

        return null;

    }

    const partes = new Intl.DateTimeFormat(
        'en-CA',
        {
            timeZone: 'America/Lima',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }
    ).formatToParts(fecha);

    const obtener = (tipo: string) =>
        partes.find(p => p.type === tipo)?.value;

    return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;

}


export function hoyCalendario(): string {

    return fechaPeruCalendario(
        new Date().toISOString()
    )!;

}


// ==========================================
// SUMAR DIAS
// ==========================================

export function sumarDiasCalendario(
    fecha: string,
    dias: number
): string {

    const valor = new Date(
        `${fecha}T00:00:00Z`
    );

    valor.setUTCDate(
        valor.getUTCDate() + dias
    );

    return valor.toISOString().slice(0, 10);

}


// ==========================================
// FORMATEAR FECHA
// ==========================================

export function mostrarFechaCalendario(
    valor: string | null
): string {

    const fecha = fechaPeruCalendario(valor);

    if (!fecha) return '—';

    const [anio, mes, dia] = fecha.split('-');

    return `${dia}/${mes}/${anio}`;

}


// ==========================================
// ESTADO DEL PLAZO
// ==========================================

export function estadoPlazoCalendario(
    evento: EventoCalendario,
    hoy = hoyCalendario()
): EstadoPlazo {

    if (evento.estado === 'CANCELADO') {

        return 'CANCELADO';

    }

    if (

        evento.estado === 'ENTREGADO' ||

        evento.estado === 'FACTURADO' ||

        (
            evento.origen === 'MARKETPLACE' &&
            evento.estado === 'ENVIADO'
        )

    ) {

        return 'COMPLETADO';

    }

    const limite = fechaPeruCalendario(
        evento.fechaLimite
    );

    if (!limite) return 'SIN_FECHA';

    if (limite < hoy) return 'VENCIDO';

    if (limite === hoy) return 'HOY';

    return 'PROXIMO';

}