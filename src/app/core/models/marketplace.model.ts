import { fechaActualPeru } from './reporte.model';
export const EMPRESAS_MARKETPLACE = [

    'CHARATEC',

    'CORPORACION CHARATEC'

] as const;


export type EmpresaMarketplace =
    typeof EMPRESAS_MARKETPLACE[number];


// ==========================================
// CANALES DE MARKETPLACE
// ==========================================

export const CANALES_MARKETPLACE = [

    'SAGA FALABELLA'

] as const;


export type CanalMarketplace =
    typeof CANALES_MARKETPLACE[number];


// ==========================================
// ESTADOS INTERNOS
// ==========================================

export const ESTADOS_MARKETPLACE = [

    'TODOS',

    'PENDIENTE',

    'ENVIADO',

    'ENTREGADO',

    'FACTURADO',

    'CANCELADO'

] as const;


export type EstadoMarketplace = Exclude<

    typeof ESTADOS_MARKETPLACE[number],

    'TODOS'

>;


// ==========================================
// PERIODOS DE CONSULTA
// ==========================================

export type PeriodoMarketplace =

    'HOY' |

    'TODOS';
export type PeriodoCompraMarketplace =
    'TODOS' |
    'MES' |
    'MES_ESPECIFICO' |
    'ANIO' |
    'PERSONALIZADO';

// ==========================================
// PEDIDO REGISTRADO
// ==========================================

export interface PedidoMarketplace {

    // IDENTIFICADORES

    id: string;

    item_id: string;

    orden_id: string;

    numero_pedido: string;


    // EMPRESA Y MARKETPLACE

    empresa: EmpresaMarketplace;

    canal: CanalMarketplace;


    // INFORMACION DEL PRODUCTO

    sku: string;

    articulo: string;

    cantidad: number;

    serie: string | null;


    // FECHAS DE SELLER CENTER

    fecha_compra: string | null;

    tiempo_envio_prometido: string | null;


    // ESTADOS

    estado_marketplace: string;

    estado: EstadoMarketplace;


    // CONTROL DE ENTREGA

    fecha_entrega: string | null;

    entregado_por: string | null;


    // CONTROL DE FACTURACION

    fecha_facturacion: string | null;

    facturado_por: string | null;

    numero_comprobante: string | null;


    // CONTROL INTERNO

    observaciones: string;

    creado_por: string | null;

    creado_at: string;

    fecha_actualizacion: string;

}


export interface FiltrosMarketplace {

    empresa: string;

    estado: string;

    fecha: PeriodoMarketplace;

    buscar: string;

    periodoCompra: PeriodoCompraMarketplace;

    desde: string;

    hasta: string;

    mes: number;

    anio: number;

}


// ==========================================
// RESULTADO PAGINADO
// ==========================================

export interface ResultadoMarketplace {

    registros: PedidoMarketplace[];

    total: number;

}


// ==========================================
// FILA ORIGINAL DEL EXCEL
// ==========================================

export interface FilaExcelMarketplace {

    'Item id': string;

    'SKU del vendedor': string;

    'Fecha de creacion': string;

    'N° orden': string;

    'Orden id': string;

    'Producto': string;

    'Fecha limite de despacho': string;

    'Estado': string;

}


// ==========================================
// RESULTADO DE IMPORTACION
// ==========================================

export interface ResultadoImportacionMarketplace {

    total: number;

    importados: number;

    actualizados: number;

    duplicados: number;

}


// ==========================================
// REGISTRO DE ENTREGA
// ==========================================

export interface EntregaMarketplaceInput {

    id: string;

    serie: string;

    observaciones?: string;

}


// ==========================================
// FACTURACION MASIVA
// ==========================================

export interface FacturacionMarketplaceInput {

    ids: string[];

}


// ==========================================
// INDICADORES DEL LISTADO
// ==========================================

export interface IndicadoresMarketplace {

    total: number;

    pendientes: number;

    enviados: number;

    entregados: number;

    facturados: number;

    cancelados: number;

}


// ==========================================
// FILTROS INICIALES
// ==========================================

export const filtrosInicialesMarketplace = (

    empresa: string = 'CHARATEC'

): FiltrosMarketplace => {

    const [anio, mes] =
        fechaActualPeru().split('-').map(Number);

    return {

        empresa,

        estado: 'ENVIADO',

        fecha: 'HOY',

        buscar: '',

        periodoCompra: 'TODOS',

        desde: '',

        hasta: '',

        mes,

        anio

    };

};

// ==========================================
// NORMALIZAR NUMERO DE SERIE
// ==========================================

export const normalizarSerie = (

    serie: string

): string =>

    serie.trim().toUpperCase();


// ==========================================
// VALIDAR NUMERO DE SERIE
// ==========================================

export const serieValida = (

    serie: string

): boolean => {

    const valor = normalizarSerie(serie);

    return valor.length >= 1 &&

           valor.length <= 100;

};
