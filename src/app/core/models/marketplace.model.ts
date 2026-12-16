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

    'SAGA FALABELLA',

    'MERCADO LIBRE',

    'RIPLEY'

] as const;


export type CanalMarketplace =
    typeof CANALES_MARKETPLACE[number];

export type OrigenMarketplace = 'MANUAL' | 'EXCEL';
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

    'CERCANOS' |

    'HOY' |

    'VENCIDOS' |

    'PROXIMOS_7' |

    'MES' |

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
// DATOS DEL CLIENTE RIPLEY

cliente_nombre?: string | null;

cliente_tipo_documento?: 'DNI' | 'CE' | null;

cliente_documento?: string | null;

    // INFORMACION DEL PRODUCTO

    sku: string;

    articulo: string;

    cantidad: number;

    precio_unitario: number | null;

    serie: string | null;

    origen_registro: OrigenMarketplace;


    // FECHAS DE SELLER CENTER
fecha_compra: string | null;

tiempo_envio_prometido: string | null;

fecha_envio: string | null;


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
    // CONTROL DE ELIMINACION LOGICA

eliminado: boolean;

eliminado_at: string | null;

eliminado_por: string | null;

motivo_eliminacion: string | null;

}
export type OrdenCompraMarketplace =
    'ASC' | 'DESC';
    export type TipoFechaSellerMarketplace =

    'COMPRA' |

    'ENVIO_PROMETIDO' |

    'ENTREGA' |

    'FACTURACION';


export type PeriodoSellerMarketplace =

    'TODOS' |

    'HOY' |

    'MES' |

    'MES_ESPECIFICO' |

    'ANIO' |

    'PERSONALIZADO';
export type TipoFechaMercadoLibre =

    'COMPRA' |

    'ENVIO' |

    'ENTREGA' |

    'FACTURACION';


export type FiltrosMercadoLibre = FiltrosMarketplace & {

    tipoFecha: TipoFechaMercadoLibre;

    periodo: PeriodoSellerMarketplace;

};

export type TipoFechaRipley = TipoFechaMercadoLibre;


export type FiltrosRipley = FiltrosMarketplace & {

    tipoFecha: TipoFechaRipley;

    periodo: PeriodoSellerMarketplace;

};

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

    ordenCompra?: OrdenCompraMarketplace;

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

    'Precio unitario'?: string | number;

    'Moneda'?: string;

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
// REGISTRO MANUAL DE PEDIDOS
// ==========================================

export interface ProductoManualMarketplaceInput {

    sku: string;

    articulo: string;

    cantidad: number;

    precio_unitario: number;

}


export interface RegistroManualMarketplaceInput {

    empresa: EmpresaMarketplace;

    numero_pedido: string;

    fecha_compra: string;

    tiempo_envio_prometido: string;

    estado_marketplace: string;

    observaciones?: string;

    productos: ProductoManualMarketplaceInput[];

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

    estado: 'TODOS',

    fecha: 'CERCANOS',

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
// ==========================================
// REGISTRO MANUAL DE MERCADO LIBRE
// ==========================================

export interface ProductoManualMercadoLibreInput {

    sku: string;

    articulo: string;

    cantidad: number;

    precio_unitario: number | null;

}


export interface RegistroManualMercadoLibreInput {

    empresa: 'CHARATEC';

    canal: 'MERCADO LIBRE';

    numero_pedido: string;

    fecha_compra: string;
tiempo_envio_prometido: string | null;
    fecha_envio: string | null;

    estado_marketplace: string;

    observaciones?: string;

    productos: ProductoManualMercadoLibreInput[];

}

export const filtrosInicialesMercadoLibre =
    (): FiltrosMercadoLibre => ({

        ...filtrosInicialesMarketplace('CHARATEC'),

        fecha: 'TODOS',

        tipoFecha: 'COMPRA',

        periodo: 'TODOS',

        ordenCompra: 'DESC'

    });

    // ==========================================
// REGISTRO MANUAL RIPLEY PE
// ==========================================

export type TipoDocumentoRipley = 'DNI' | 'CE';

export interface ProductoManualRipleyInput {

    sku: string;

    articulo: string;

    cantidad: number;

    precio_unitario: number | null;

}

export interface RegistroManualRipleyInput {

    empresa: 'CHARATEC';

    canal: 'RIPLEY';

    numero_pedido: string;

    fecha_compra: string;

    tiempo_envio_prometido?: string | null;

    fecha_envio: string | null;

    estado_marketplace: string;

    observaciones?: string;

    productos: ProductoManualRipleyInput[];

}

// ==========================================
// FILTROS INICIALES RIPLEY
// ==========================================
export const filtrosInicialesRipley =
    (): FiltrosRipley => ({

        ...filtrosInicialesMarketplace('CHARATEC'),

        fecha: 'TODOS',

        tipoFecha: 'COMPRA',

        periodo: 'TODOS',

        ordenCompra: 'DESC'

    });