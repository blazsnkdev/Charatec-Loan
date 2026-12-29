
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';
import {
    Venta,
    VentaItem,
    VentaAbono,
    estadoPago
} from '../models/venta.model';

import {
    FiltrosReporte,
    ResultadoReporte,
    RangoFechas,
    MovimientoReporte,
    AbonoReporte,
    ProductoReporte,
    UnidadReporte,
    DataGeneral,
    filtrosIniciales,
    obtenerRango,
    sumarDias,
    CANALES_REPORTE_VENTAS,
    PLATAFORMAS_REPORTE,
    CRITERIOS_FECHA_GRAFICO_VENTAS,
    columnaFechaVentaReporte
} from '../models/reporte.model';

import { PedidoMarketplace } from '../models/marketplace.model';


// ==========================================
// RELACIONES INTERNAS
// ==========================================

type VentaRelacion = Pick<
    Venta,
    'numero' | 'canal' | 'tipo' |
    'nombres' | 'apellidos' | 'fecha_venta'
>;

type AbonoRelacionado = VentaAbono & {
    venta: VentaRelacion;
};

type ProductoRelacionado = VentaItem & {
    venta: VentaRelacion;
};


@Injectable({
    providedIn: 'root'
})
export class ReportesService {


    // ==========================================
    // CONEXION SUPABASE
    // ==========================================

    private readonly c =
        inject(SupabaseService).client;

    private readonly limite = 100;


    // ==========================================
    // PAGINACION GENERAL
    // ==========================================

    private async paginar<T>(

        consultar: (
            desde: number,
            hasta: number
        ) => PromiseLike<{
            data: unknown[] | null;
            error: unknown;
        }>

    ): Promise<T[]> {

        const registros: T[] = [];

        let inicio = 0;

        while (true) {

            const { data, error } =
                await consultar(

                    inicio,

                    inicio + this.limite - 1

                );

            if (error) throw error;

            const filas = (data || []) as T[];

            registros.push(...filas);

            if (filas.length === 0) {

                break;

            }

            inicio += filas.length;

        }

        return registros;

    }


    // ==========================================
    // VALIDAR RANGO DE FECHAS
    // ==========================================

    private validarRango(
        rango: RangoFechas
    ): void {

        const fechaValida = (valor: string) => {

            if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

                return false;

            }

            const fecha = new Date(
                `${valor}T00:00:00Z`
            );

            return Number.isFinite(fecha.getTime()) &&
                fecha.toISOString().slice(0, 10) === valor;

        };

        if (
            (rango.desde && !fechaValida(rango.desde)) ||
            (rango.hasta && !fechaValida(rango.hasta))
        ) {

            throw new Error(
                'Selecciona fechas válidas.'
            );

        }

        if (
            rango.desde &&
            rango.hasta &&
            rango.desde > rango.hasta
        ) {

            throw new Error(
                'La fecha inicial no puede ser mayor a la fecha final.'
            );

        }

    }


    // ==========================================
    // FECHAS CON ZONA HORARIA PERU
    // ==========================================

    private inicioDia(fecha: string): string {

        return `${fecha}T00:00:00-05:00`;

    }


    private finDia(fecha: string): string {

        return `${sumarDias(fecha, 1)}T00:00:00-05:00`;

    }


    // ==========================================
    // CONSULTAR VENTAS Y SEPARACIONES
    // ==========================================

    async consultarVentas(

        filtros: FiltrosReporte,

        rango: RangoFechas = obtenerRango(filtros),

        incluirFalabella: boolean = false

    ): Promise<Venta[]> {

        this.validarRango(rango);

        return this.paginar<Venta>(

            (desde, hasta) => {

                let query = this.c

                    .from('ventas')

                    .select(`
                        *,
                        items:venta_items(
                            *,
                            series:venta_item_series(*)
                        ),
                        abonos:venta_abonos(*)
                    `)
                    .eq('eliminado', false);


                // TIPO DE OPERACION

                if (filtros.tipo) {

                    query = query.eq(
                        'tipo',
                        filtros.tipo
                    );

                }


                // EXCLUIR FALABELLA DE REPORTES DE VENTAS

                if (!incluirFalabella) {
                    query = query.in('canal', [...CANALES_REPORTE_VENTAS]);
                }

                // CANAL COMERCIAL

                if (filtros.canal) {

                    query = query.eq(
                        'canal',
                        filtros.canal
                    );

                }


                // ESTADO DE ENTREGA

                if (filtros.estado) {

                    query = query.eq(
                        'estado_entrega',
                        filtros.estado
                    );

                }


                // ==========================================
                // CRITERIO DE FECHA - VENTAS
                // ==========================================

                const columnaFecha = columnaFechaVentaReporte(filtros.criterioFecha);
                const esTimestamp = columnaFecha === 'fecha_entregado' ||
                    columnaFecha === 'actualizado_at';

                // Sin fecha no existe un periodo al cual asignar el registro.
                if (columnaFecha !== 'fecha_venta') {
                    query = query.not(columnaFecha, 'is', null);
                }

                if (columnaFecha === 'fecha_entregado') {
                    query = query.eq('estado_entrega', 'ENTREGADO');
                }

                if (rango.desde) {

                    query = query.gte(
                        columnaFecha,
                        esTimestamp
                            ? this.inicioDia(rango.desde)
                            : rango.desde
                    );

                }

                if (rango.hasta) {

                    query = esTimestamp

                        ? query.lt(
                            columnaFecha,
                            this.finDia(rango.hasta)
                        )

                        : query.lte(
                            columnaFecha,
                            rango.hasta
                        );

                }


                return query

                    .order(columnaFecha, {
                        ascending: false,
                        nullsFirst: false
                    })

                    .order('numero', {
                        ascending: false
                    })

                    .order('id', {
                        ascending: false
                    })

                    .range(desde, hasta);

            }

        );

    }


    // ==========================================
    // CONSULTAR MOVIMIENTOS
    // ==========================================

    async consultarMovimientos(

        filtros: FiltrosReporte,

        rango: RangoFechas = obtenerRango(filtros)

    ): Promise<MovimientoReporte[]> {

        this.validarRango(rango);
        const columnaFecha = filtros.criterioFecha === 'ENTREGA' ? 'recibido_at' : 'creado_at';

        return this.paginar<MovimientoReporte>(

            (desde, hasta) => {

                let query = this.c

                    .from('movimientos')

                    .select(`
                        id,
                        numero,
                        tipo,
                        emisor,
                        receptor,
                        responsable,
                        observaciones,
                        items,
                        moneda,
                        incluye_igv,
                        creado_at,
                        recibido_at,
                        recibido_por,
                        observacion_recepcion,
                        vence_at
                    `);


                // PASE / PRESTAMO / VENTA

                if (filtros.tipo) {

                    query = query.eq(
                        'tipo',
                        filtros.tipo
                    );

                }


                // RECEPTOR

                if (filtros.receptor) {
                    query = query.eq('receptor', filtros.receptor);
                }

                // MONEDA: compatibilidad con otros consumidores del servicio

                if (filtros.moneda) {

                    query = query.eq(
                        'moneda',
                        filtros.moneda
                    );

                }


                // MOVIMIENTOS RECIBIDOS

                if (filtros.estado === 'RECIBIDO') {

                    query = query.not(
                        'recibido_at',
                        'is',
                        null
                    );

                }


                // MOVIMIENTOS PENDIENTES

                if (filtros.estado === 'PENDIENTE') {

                    query = query.is(
                        'recibido_at',
                        null
                    );

                }


                if (columnaFecha === 'recibido_at') {
                    query = query.not('recibido_at', 'is', null);
                }

                // FECHA INICIAL

                if (rango.desde) {

                    query = query.gte(

                        columnaFecha,

                        this.inicioDia(rango.desde)

                    );

                }


                // FECHA FINAL

                if (rango.hasta) {

                    query = query.lt(

                        columnaFecha,

                        this.finDia(rango.hasta)

                    );

                }


                return query

                    .order(columnaFecha, {
                        ascending: false
                    })

                    .order('id', {
                        ascending: false
                    })

                    .range(desde, hasta);

            }

        );

    }


    // ==========================================
    // CONSULTAR ABONOS
    // ==========================================

    async consultarAbonos(

        filtros: FiltrosReporte,

        rango: RangoFechas = obtenerRango(filtros),

        incluirFalabella: boolean = false

    ): Promise<AbonoReporte[]> {

        this.validarRango(rango);

        const registros =
            await this.paginar<AbonoRelacionado>(

                (desde, hasta) => {

                    let query = this.c

                        .from('venta_abonos')

                        .select(`
                            *,
                            venta:ventas!inner(
                                numero,
                                canal,
                                tipo,
                                nombres,
                                apellidos,
                                fecha_venta
                            )
                        `);


                    // EXCLUIR FALABELLA DE REPORTES DE ABONOS

                    // INCLUIR SOLO CANALES DE VENTA DIRECTA

                    if (!incluirFalabella) {
                        query = query.in(
                            'venta.canal',
                            [...CANALES_REPORTE_VENTAS]
                        );
                    }

                    // CANAL COMERCIAL

                    if (filtros.canal) {

                        query = query.eq(
                            'venta.canal',
                            filtros.canal
                        );

                    }


                    // TIPO DE OPERACION

                    if (filtros.tipo) {

                        query = query.eq(
                            'venta.tipo',
                            filtros.tipo
                        );

                    }


                    // FECHA DEL ABONO

                    if (rango.desde) {

                        query = query.gte(

                            'creado_at',

                            this.inicioDia(rango.desde)

                        );

                    }


                    if (rango.hasta) {

                        query = query.lt(

                            'creado_at',

                            this.finDia(rango.hasta)

                        );

                    }


                    return query

                        .order('creado_at', {
                            ascending: false
                        })

                        .order('id', {
                            ascending: false
                        })

                        .range(desde, hasta);

                }

            );


        // CONVERTIR AL MODELO ABONO REPORTE

        return registros.map(registro => {

            const { venta, ...abono } = registro;

            return {

                ...abono,

                numero_venta: venta.numero,

                canal: venta.canal,

                cliente:
                    `${venta.nombres} ${venta.apellidos}`,

                tipo: venta.tipo

            };

        });

    }


    // ==========================================
    // CONSULTAR PRODUCTOS VENDIDOS
    // ==========================================

    async consultarProductos(): Promise<ProductoReporte[]> {

        const registros =
            await this.paginar<ProductoRelacionado>(

                (desde, hasta) => {

                    return this.c

                        .from('venta_items')

                        .select(`
                            *,
                            venta:ventas!inner(
                                numero,
                                canal,
                                tipo,
                                nombres,
                                apellidos,
                                fecha_venta
                            )
                        `)

                        .order('id', {
                            ascending: true
                        })

                        .range(desde, hasta);

                }

            );


        return registros.map(registro => {

            const { venta, ...producto } = registro;

            return {

                ...producto,

                numero_venta: venta.numero,

                fecha_venta: venta.fecha_venta,

                canal: venta.canal

            };

        });

    }


    async consultarPedidos(

        filtros: FiltrosReporte,

        rango: RangoFechas = obtenerRango(filtros),
        consolidado = false

    ): Promise<PedidoMarketplace[]> {

        this.validarRango(rango);

        const plataforma =
            filtros.canal || 'SAGA FALABELLA';

        if (!PLATAFORMAS_REPORTE.some(
            p => p === plataforma
        )) {

            throw new Error('Plataforma inválida.');

        }

        const empresa =
            consolidado || plataforma === 'SAGA FALABELLA'
                ? filtros.empresa
                : 'CHARATEC';

        if (
            empresa &&
            ![
                'TODOS',
                'CHARATEC',
                'CORPORACION CHARATEC'
            ].includes(empresa)
        ) {

            throw new Error('Empresa inválida.');

        }

        // ======================================
        // COLUMNA DE FECHA SEGUN CRITERIO
        // ======================================

        let columnaFecha = 'fecha_compra';

        switch (filtros.criterioFecha) {

            case 'ENVIO':

                columnaFecha = 'fecha_envio';

                break;

            case 'DESPACHO':

                if (plataforma !== 'SAGA FALABELLA') {

                    throw new Error(
                        'El despacho prometido solo aplica a Saga Falabella.'
                    );

                }

                columnaFecha = 'tiempo_envio_prometido';

                break;

            case 'ENTREGA':

                columnaFecha = 'fecha_entrega';

                break;

            case 'FACTURACION':

                columnaFecha = 'fecha_facturacion';

                break;

            default:

                columnaFecha = 'fecha_compra';

                break;

        }

        const esFechaSimple =
            columnaFecha === 'fecha_envio';

        return this.paginar<PedidoMarketplace>(

            (desde, hasta) => {

                let query = this.c

                    .from('marketplace_pedidos')

                    .select('*')

                    .eq('eliminado', false)

                    .eq('canal', plataforma);

                // EMPRESA

                if (empresa && empresa !== 'TODOS') {

                    query = query.eq(
                        'empresa',
                        empresa
                    );

                } else {

                    query = query.in('empresa', [

                        'CHARATEC',

                        'CORPORACION CHARATEC'

                    ]);

                }

                // ESTADO

                if (
                    filtros.estado &&
                    filtros.estado !== 'TODOS'
                ) {

                    query = query.eq(
                        'estado',
                        filtros.estado
                    );

                }

                if (consolidado && columnaFecha === 'fecha_entrega') {
                    query = query.not('fecha_entrega', 'is', null);
                }

                // FECHA INICIAL

                if (rango.desde) {

                    query = query.gte(

                        columnaFecha,

                        esFechaSimple
                            ? rango.desde
                            : this.inicioDia(rango.desde)

                    );

                }

                // FECHA FINAL

                if (rango.hasta) {

                    query = esFechaSimple

                        ? query.lte(
                            columnaFecha,
                            rango.hasta
                        )

                        : query.lt(
                            columnaFecha,
                            this.finDia(rango.hasta)
                        );

                }

                // ORDENAMIENTO Y PAGINACION

                return query

                    .order(columnaFecha, {

                        ascending: false,

                        nullsFirst: false

                    })

                    .order('id', {

                        ascending: false

                    })

                    .range(desde, hasta);

            }

        );

    }
    // ==========================================
    // REPORTE POR UNIDADES - VENTAS DIRECTAS
    // ==========================================

    private generarUnidadesVentas(
        ventas: Venta[]
    ): UnidadReporte[] {

        const unidades: UnidadReporte[] = [];

        for (const venta of ventas) {

            const productos = [...(venta.items || [])]
                .sort((a, b) =>
                    (a.posicion ?? 0) - (b.posicion ?? 0)
                );

            for (const item of productos) {

                const cantidad = Number(item.cantidad);

                if (
                    !Number.isInteger(cantidad) ||
                    cantidad < 1
                ) {

                    throw new Error(
                        'Cantidad de producto inválida.'
                    );

                }

                for (
                    let unidad = 1;
                    unidad <= cantidad;
                    unidad++
                ) {

                    const registroSerie = (item.series || [])
                        .find(s => s.unidad === unidad);

                    unidades.push({

                        id: `${venta.id}-${item.id}-${unidad}`,

                        correlativo: unidades.length + 1,

                        numero_operacion:
                            String(venta.numero).padStart(6, '0'),

                        canal: venta.canal,

                        empresa: venta.canal_whatsapp || '',

                        tipo: venta.tipo,

                        sku: '',

                        articulo: item.nombre,

                        serie: registroSerie?.serie || '',

                        unidad,

                        cantidad: 1,

                        fecha_venta: venta.fecha_venta,

                        fecha_envio: null,

                        fecha_entrega: venta.fecha_entregado,

                        cliente:
                            `${venta.nombres} ${venta.apellidos}`.trim(),

                        responsable: venta.responsable || '',

                        estado: venta.estado_entrega,

                        estado_pago: estadoPago(venta),

                        precio_unitario: Number(item.precio)

                    });

                }

            }

        }

        return unidades;

    }
    // ==========================================
    // REPORTE POR UNIDADES - MOVIMIENTOS
    // ==========================================

    private generarUnidadesMovimientos(
        movimientos: MovimientoReporte[]
    ): UnidadReporte[] {
        const unidades: UnidadReporte[] = [];

        for (const m of movimientos) {
            (m.items || []).forEach((item, indice) => {
                const cantidad = Number(item.cantidad);
                if (!Number.isInteger(cantidad) || cantidad < 1) {
                    throw new Error(`Cantidad inválida en movimiento ${m.numero}.`);
                }

                for (let unidad = 1; unidad <= cantidad; unidad++) {
                    unidades.push({
                        id: `${m.id}-${indice}-${unidad}`,
                        correlativo: unidades.length + 1,
                        numero_operacion: String(m.numero).padStart(6, '0'),
                        canal: '',
                        empresa: m.emisor,
                        tipo: m.tipo,
                        sku: '',
                        articulo: item.nombre,
                        serie: (item.series || [])[unidad - 1] || '',
                        unidad,
                        cantidad: 1,
                        fecha_venta: m.creado_at,
                        fecha_envio: null,
                        fecha_entrega: m.recibido_at,
                        cliente: m.receptor,
                        responsable: m.responsable || '',
                        estado: m.recibido_at ? 'RECIBIDO' : 'PENDIENTE',
                        estado_pago: '',
                        precio_unitario: Math.round(Number(item.precio) * 100) / 100,
                        moneda: m.moneda || 'USD'
                    });
                }
            });
        }

        return unidades;
    }

    // ==========================================
    // REPORTE POR UNIDADES - MARKETPLACE
    // ==========================================

    private generarUnidadesMarketplace(
        pedidos: PedidoMarketplace[]
    ): UnidadReporte[] {

        const unidades: UnidadReporte[] = [];

        for (const pedido of pedidos) {

            const cantidad = Number(pedido.cantidad);

            if (
                !Number.isInteger(cantidad) ||
                cantidad < 1
            ) {

                throw new Error(
                    'Cantidad de pedido inválida.'
                );

            }

            for (
                let unidad = 1;
                unidad <= cantidad;
                unidad++
            ) {

                unidades.push({

                    id: `${pedido.id}-${unidad}`,

                    correlativo: unidades.length + 1,

                    numero_operacion: pedido.numero_pedido,

                    canal: pedido.canal,

                    empresa: pedido.empresa,

                    tipo: 'VENTA',

                    sku: pedido.sku || '',

                    articulo: pedido.articulo,

                    serie: unidad === 1
                        ? (pedido.serie || '')
                        : '',

                    unidad,

                    cantidad: 1,

                    fecha_venta: pedido.fecha_compra,

                    fecha_envio: pedido.fecha_envio,

                    fecha_envio_prometido:
                        pedido.tiempo_envio_prometido,

                    fecha_entrega: pedido.fecha_entrega,

                    fecha_facturacion:
                        pedido.fecha_facturacion,

                    cliente: pedido.cliente_nombre || '',

                    responsable: '',

                    estado: pedido.estado,

                    estado_pago: '',

                    precio_unitario:
                        pedido.precio_unitario === null ||
                            pedido.precio_unitario === undefined
                            ? null
                            : Number(pedido.precio_unitario)

                });

            }

        }

        return unidades;

    }
    // ==========================================
    // GENERAR REPORTE SEGUN MODULO
    // ==========================================

    async consultar(

        filtros: FiltrosReporte

    ): Promise<ResultadoReporte> {

        const configuracion = { ...filtros };
        // ==========================================
        // NORMALIZAR CRITERIO DE FECHA
        // ==========================================

        if (configuracion.modulo === 'TODOS') {
            configuracion.criterioFecha = configuracion.criterioFecha === 'ENTREGA' ? 'ENTREGA' : 'VENTA';
            configuracion.canal = '';
            configuracion.tipo = '';
            configuracion.empresa = '';
            configuracion.receptor = '';
            configuracion.moneda = '';
        } else if (configuracion.modulo === 'VENTAS') {

            if (!CRITERIOS_FECHA_GRAFICO_VENTAS.some(
                c => c.valor === configuracion.criterioFecha
            )) {

                configuracion.criterioFecha = 'VENTA';

            }

        } else if (configuracion.modulo === 'PEDIDOS') {

            if (
                !configuracion.criterioFecha ||
                configuracion.criterioFecha === 'VENTA'
            ) {

                configuracion.criterioFecha = 'COMPRA';

            }

        } else {

            delete configuracion.criterioFecha;

        }
        configuracion.modalidad ??= 'OPERACIONES';

        if (
            configuracion.modulo !== 'VENTAS' &&
            configuracion.modulo !== 'PEDIDOS' &&
            configuracion.modulo !== 'MOVIMIENTOS'
        ) {

            configuracion.modalidad = 'OPERACIONES';

        }
        if (configuracion.modulo === 'PEDIDOS') {
            configuracion.canal ||= 'SAGA FALABELLA';
            if (configuracion.canal !== 'SAGA FALABELLA') configuracion.empresa = 'CHARATEC';
        }
        if (configuracion.modulo === 'MOVIMIENTOS') configuracion.moneda = '';

        if (
            configuracion.periodo === 'PERSONALIZADO' &&
            (!configuracion.desde || !configuracion.hasta)
        ) {

            throw new Error(
                'Completa las fechas del reporte.'
            );

        }

        const rango = obtenerRango(configuracion);

        this.validarRango(rango);


        const resultado: ResultadoReporte = {

            modulo: configuracion.modulo,

            filtros: configuracion,

            rango,

            ventas: [],

            movimientos: [],

            abonos: [],
            pedidos: [],

            unidades: [],

            cantidad: 0,

            generado_at: new Date().toISOString()

        };


        switch (configuracion.modulo) {
            case 'TODOS': {
                // Los canales directos y las plataformas son fuentes excluyentes.
                // El estado común se aplica después de consultar para interpretar cada módulo.
                const base = { ...configuracion, estado: '' };
                const [ventas, movimientos, ...pedidos] = await Promise.all([
                    this.consultarVentas({ ...base, modulo: 'VENTAS' }, rango),
                    this.consultarMovimientos({ ...base, modulo: 'MOVIMIENTOS' }, rango),
                    ...PLATAFORMAS_REPORTE.map(canal => this.consultarPedidos({
                        ...base, modulo: 'PEDIDOS', canal,
                        criterioFecha: base.criterioFecha === 'ENTREGA' ? 'ENTREGA' : 'COMPRA'
                    }, rango, true))
                ] as const);
                const incluir = (estado: string) => {
                    switch (configuracion.estado) {
                        case 'COMPLETADO': return ['ENTREGADO', 'FACTURADO', 'RECIBIDO'].includes(estado);
                        case 'PENDIENTE': return ['PENDIENTE', 'ENVIADO'].includes(estado);
                        case 'CANCELADO': return estado === 'CANCELADO';
                        default: return !configuracion.estado || estado === configuracion.estado;
                    }
                };
                resultado.ventas = ventas.filter(v => incluir(v.estado_entrega));
                resultado.movimientos = movimientos.filter(m => incluir(m.recibido_at ? 'RECIBIDO' : 'PENDIENTE'));
                resultado.pedidos = pedidos.flat().filter(p => incluir(p.estado));
                resultado.cantidad = resultado.ventas.length + resultado.movimientos.length + resultado.pedidos.length;
                break;
            }
            case 'PEDIDOS': {

                const pedidos = await this.consultarPedidos(
                    configuracion,
                    rango
                );

                resultado.pedidos = pedidos;

                if (configuracion.modalidad === 'UNIDADES') {

                    resultado.unidades =
                        this.generarUnidadesMarketplace(pedidos);

                    resultado.cantidad =
                        resultado.unidades.length;

                } else {

                    resultado.cantidad = pedidos.length;

                }

                break;

            }


            // VENTAS Y SEPARACIONES
            case 'VENTAS': {

                resultado.ventas =
                    await this.consultarVentas(
                        configuracion,
                        rango
                    );

                if (configuracion.modalidad === 'UNIDADES') {

                    resultado.unidades =
                        this.generarUnidadesVentas(
                            resultado.ventas
                        );

                    resultado.cantidad =
                        resultado.unidades.length;

                } else {

                    resultado.cantidad =
                        resultado.ventas.length;

                }

                break;

            }


            // MOVIMIENTOS

            case 'MOVIMIENTOS':

                resultado.movimientos =
                    await this.consultarMovimientos(
                        configuracion,
                        rango
                    );

                if (configuracion.modalidad === 'UNIDADES') {
                    resultado.unidades =
                        this.generarUnidadesMovimientos(resultado.movimientos);
                    resultado.cantidad = resultado.unidades.length;
                } else {
                    resultado.cantidad = resultado.movimientos.length;
                }

                break;


            // ABONOS

            case 'ABONOS':

                resultado.abonos =
                    await this.consultarAbonos(
                        configuracion,
                        rango
                    );

                resultado.cantidad =
                    resultado.abonos.length;

                break;

        }

        return resultado;

    }


    // ==========================================
    // EXPORTACION GENERAL DE INFORMACION
    // ==========================================

    async obtenerDataGeneral(): Promise<DataGeneral> {

        const filtros: FiltrosReporte = {

            ...filtrosIniciales(),

            periodo: 'TODOS',

            tipo: '',

            canal: '',

            estado: '',

            desde: '',

            hasta: '',

            moneda: ''

        };


        // CONSULTAS EN PARALELO

        const [

            ventas,

            productos,

            abonos,

            movimientos

        ] = await Promise.all([

            this.consultarVentas({
                ...filtros,
                modulo: 'VENTAS'
            }, obtenerRango(filtros), true),

            this.consultarProductos(),

            this.consultarAbonos({
                ...filtros,
                modulo: 'ABONOS'
            }, obtenerRango(filtros), true),

            this.consultarMovimientos({
                ...filtros,
                modulo: 'MOVIMIENTOS'
            })

        ]);


        // RESULTADO GENERAL

        return {

            ventas,

            productos,

            abonos,

            movimientos,

            generado_at: new Date().toISOString()

        };

    }

}
