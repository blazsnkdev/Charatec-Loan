import {

    filtrosIniciales,

    obtenerRango

} from '../models/reporte.model';
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {

    PedidoMarketplace,

    FiltrosMarketplace,

    ResultadoMarketplace,

    EntregaMarketplaceInput,

    IndicadoresMarketplace,

    RegistroManualMarketplaceInput,

    EMPRESAS_MARKETPLACE,

    normalizarSerie,

    serieValida

} from '../models/marketplace.model';

// Filtro adicional exclusivo de Seller Center (Saga Falabella).
export type FiltrosSellerMarketplace = FiltrosMarketplace & {
    ordenCompra?: 'ASC' | 'DESC';
};

@Injectable({

    providedIn: 'root'

})

export class MarketplaceService {


    // ==========================================
    // CONEXION SUPABASE
    // ==========================================

    private readonly c =
        inject(SupabaseService).client;


    private readonly tabla =
        'marketplace_pedidos';


    private readonly canal =
        'SAGA FALABELLA';


    // ==========================================
    // LISTAR PEDIDOS ACTIVOS MARKETPLACE
    // ==========================================

    async listar(

        filtros: FiltrosSellerMarketplace,

        pagina: number,

        limite: number

    ): Promise<ResultadoMarketplace> {

        this.validarEmpresa(filtros.empresa);


        // ======================================
        // VALIDAR PAGINACION
        // ======================================

        if (
            !Number.isInteger(pagina) ||
            pagina < 0 ||
            !Number.isInteger(limite) ||
            limite < 1 ||
            limite > 100
        ) {

            throw new Error('Paginación inválida.');

        }


        // ======================================
        // OBTENER RANGO DE FECHA DE COMPRA
        // ======================================

        const rangoCompra = obtenerRango({

            ...filtrosIniciales(),

            periodo: filtros.periodoCompra,

            desde: filtros.desde,

            hasta: filtros.hasta,

            mes: filtros.mes,

            anio: filtros.anio

        });


        if (

            rangoCompra.desde &&

            rangoCompra.hasta &&

            rangoCompra.desde > rangoCompra.hasta

        ) {

            throw new Error(
                'La fecha desde no puede superar la fecha hasta.'
            );

        }


        // ======================================
        // CONSULTAR SUPABASE
        // ======================================

        const { data, error } = await this.c.rpc(

            'listar_pedidos_marketplace_orden',

            {

                p_empresa: filtros.empresa,

                p_estado: filtros.estado || 'TODOS',

                p_periodo_envio: filtros.fecha,

                p_buscar: (filtros.buscar || '')
                    .trim()
                    .slice(0, 100),

                p_compra_desde:
                    rangoCompra.desde || null,

                p_compra_hasta:
                    rangoCompra.hasta || null,

                p_pagina: pagina,

                p_limite: limite,

                p_orden_compra: filtros.ordenCompra ?? 'DESC'

            }

        );


        if (error) throw error;


        // ======================================
        // DEVOLVER RESULTADOS
        // ======================================

        const resultado =
            data as ResultadoMarketplace | null;


        return {

            registros:

                resultado?.registros ?? [],

            total:

                Number(resultado?.total ?? 0)

        };

    }
    // ==========================================
    // CONSULTAR DETALLE DEL PEDIDO
    // ==========================================

    async detalle(

        id: string,

        empresa: string

    ): Promise<PedidoMarketplace> {


        this.validarEmpresa(empresa);


        const { data, error } = await this.c

            .from(this.tabla)

            .select('*')

            .eq('id', id)

            .eq('empresa', empresa)

            .eq('canal', this.canal)

            .eq('eliminado', false)

            .single();


        if (error) throw error;


        return data as PedidoMarketplace;

    }


    // ==========================================
    // IMPORTAR EXCEL DE SELLER CENTER
    // ==========================================

    // ==========================================
    // IMPORTAR EXCEL DE SELLER CENTER
    // ==========================================

    async importarExcel(

        empresa: string,

        rows: Record<string, unknown>[]

    ): Promise<number> {

        this.validarEmpresa(empresa);

        if (!rows.length) {

            throw new Error(
                'No existen pedidos para importar.'
            );

        }

        if (rows.length > 5000) {

            throw new Error(
                'El archivo supera el máximo de 5000 pedidos.'
            );

        }

        // ENVIAR SOLO LAS COLUMNAS AUTORIZADAS

        const items = rows.map(row => ({

            'Item id':
                String(row['Item id'] ?? '').trim(),

            'SKU del vendedor':
                String(row['SKU del vendedor'] ?? '').trim(),

            'Fecha de creacion':
                String(row['Fecha de creacion'] ?? '').trim(),

            'N° orden':
                String(row['N° orden'] ?? '').trim(),

            'Orden id':
                String(row['Orden id'] ?? '').trim(),

            'Producto':
                String(row['Producto'] ?? '').trim(),

            'Fecha limite de despacho':
                String(
                    row['Fecha limite de despacho'] ?? ''
                ).trim(),

            'Estado':
                String(row['Estado'] ?? '').trim(),

            // NUEVOS CAMPOS

            'Precio unitario':
                String(row['Precio unitario'] ?? '').trim(),

            'Moneda':
                String(row['Moneda'] ?? '').trim()

        }));

        const { data, error } = await this.c.rpc(

            'importar_marketplace_excel',

            {

                p_empresa: empresa,

                p_items: items

            }

        );

        if (error) throw error;

        return Number(data ?? 0);

    }

    // ==========================================
    // REGISTRAR PEDIDO MANUAL
    // ==========================================

    async registrarManual(

        pedido: RegistroManualMarketplaceInput

    ): Promise<number> {

        this.validarEmpresa(pedido.empresa);

        const numeroPedido =
            pedido.numero_pedido.trim();

const estadoMarketplace = 'Pendiente';

        const observaciones =
            pedido.observaciones?.trim() || '';


        // VALIDAR NUMERO DE PEDIDO

        if (
            !numeroPedido ||
            numeroPedido.length > 100
        ) {

            throw new Error(
                'Ingresa un número de pedido válido.'
            );

        }


    


        // VALIDAR FECHAS

        const formatoFecha =
            /^\d{4}-\d{2}-\d{2}$/;

        if (
            !formatoFecha.test(pedido.fecha_compra) ||
            !formatoFecha.test(pedido.tiempo_envio_prometido)
        ) {

            throw new Error(
                'Ingresa las fechas de compra y despacho.'
            );

        }

        if (
            pedido.tiempo_envio_prometido <
            pedido.fecha_compra
        ) {

            throw new Error(
                'La fecha de despacho no puede ser anterior a la fecha de compra.'
            );

        }


        // VALIDAR OBSERVACIONES

        if (observaciones.length > 1000) {

            throw new Error(
                'Las observaciones superan los 1000 caracteres.'
            );

        }


        // VALIDAR PRODUCTOS

        if (
            !pedido.productos?.length ||
            pedido.productos.length > 100
        ) {

            throw new Error(
                'Debes agregar entre 1 y 100 productos.'
            );

        }

        let totalUnidades = 0;


        const productos = pedido.productos.map(producto => {

            const sku = producto.sku.trim();

            const articulo = producto.articulo.trim();

            const cantidad = Number(producto.cantidad);

            const precio = Number(producto.precio_unitario);


            if (!sku || sku.length > 150) {

                throw new Error(
                    'Ingresa un SKU válido.'
                );

            }


            if (!articulo || articulo.length > 1000) {

                throw new Error(
                    `Ingresa el nombre del producto ${sku}.`
                );

            }


            if (
                !Number.isInteger(cantidad) ||
                cantidad < 1 ||
                cantidad > 100
            ) {

                throw new Error(
                    `Cantidad inválida para el SKU ${sku}.`
                );

            }


            if (
                !Number.isFinite(precio) ||
                precio <= 0 ||
                precio >= 1000000000000 ||
                !/^\d{1,12}(\.\d{1,2})?$/.test(String(precio))
            ) {

                throw new Error(
                    `Precio unitario inválido para el SKU ${sku}.`
                );

            }


            totalUnidades += cantidad;


            return {

                sku,

                articulo,

                cantidad,

                precio_unitario: precio

            };

        });


        // VALIDAR TOTAL DE UNIDADES

        if (totalUnidades > 500) {

            throw new Error(
                'El pedido no puede superar 500 unidades.'
            );

        }


        // ENVIAR INFORMACION A SUPABASE

        const { data, error } = await this.c.rpc(

            'registrar_pedido_marketplace',

            {

                p: {

                    empresa: pedido.empresa,

                    numero_pedido: numeroPedido,

                    fecha_compra: pedido.fecha_compra,

                    tiempo_envio_prometido:
                        pedido.tiempo_envio_prometido,

                    estado_marketplace: estadoMarketplace,

                    observaciones,

                    productos

                }

            }

        );


        if (error) throw error;


        return Number(data ?? 0);

    }
    // ==========================================
    // REGISTRAR SERIE Y CONFIRMAR ENTREGA
    // ==========================================

    async modificarSeries(
        empresa: string,
        cambios: { id: string; serie_anterior: string; serie: string }[]
    ): Promise<number> {
        this.validarEmpresa(empresa);
        if (!cambios.length || cambios.length > 100) {
            throw new Error('Selecciona entre 1 y 100 registros.');
        }
        const items = cambios.map(c => ({
            id: c.id,
            serie_anterior: c.serie_anterior,
            serie: normalizarSerie(c.serie)
        }));
        if (items.some(c => !serieValida(c.serie))) {
            throw new Error('Revisa los números de serie.');
        }
        const { data, error } = await this.c.rpc('modificar_series_seller', {
            p_empresa: empresa,
            p_cambios: items
        });
        if (error) throw error;
        return Number(data ?? 0);
    }

    async registrarEntrega(

        empresa: string,

        pedido: EntregaMarketplaceInput

    ): Promise<PedidoMarketplace> {


        this.validarEmpresa(empresa);


        const serie =
            normalizarSerie(pedido.serie);


        if (!serieValida(serie)) {

            throw new Error(
                'Ingresa un número de serie válido.'
            );

        }


        const { data, error } = await this.c.rpc(

            'registrar_entrega_marketplace',

            {

                p_id: pedido.id,

                p_empresa: empresa,

                p_serie: serie,

                p_observaciones:
                    pedido.observaciones?.trim() || ''

            }

        );


        if (error) throw error;


        return data as PedidoMarketplace;

    }


    // ==========================================
    // FACTURACION MASIVA
    // ==========================================

    async facturarPedidos(

        empresa: string,

        ids: string[]

    ): Promise<number> {


        this.validarEmpresa(empresa);


        const seleccion = [

            ...new Set(
                ids.filter(id => !!id)
            )

        ];


        if (!seleccion.length) {

            throw new Error(
                'Selecciona al menos un pedido.'
            );

        }


        if (seleccion.length > 500) {

            throw new Error(
                'Puedes seleccionar hasta 500 pedidos por operación.'
            );

        }


        const { data, error } = await this.c.rpc(

            'facturar_pedidos_marketplace',

            {

                p_empresa: empresa,

                p_ids: seleccion

            }

        );


        if (error) throw error;


        return Number(data ?? 0);

    }
// ==========================================
// ELIMINACION LOGICA DE PEDIDOS
// ==========================================

async eliminarPedidos(

    empresa: string,

    ids: string[],

    motivo: string

): Promise<number> {

    this.validarEmpresa(empresa);


    const seleccion = [

        ...new Set(
            ids.filter(id => !!id)
        )

    ];


    if (
        seleccion.length < 1 ||
        seleccion.length > 500
    ) {

        throw new Error(
            'Selecciona entre 1 y 500 registros.'
        );

    }


    const motivoEliminacion =
        (motivo || '').trim();


    if (

        !motivoEliminacion ||

        motivoEliminacion.length > 1000

    ) {

        throw new Error(
            'Ingresa un motivo de eliminación válido.'
        );

    }


    const { data, error } = await this.c.rpc(

        'eliminar_pedidos_marketplace',

        {

            p_empresa: empresa,

            p_ids: seleccion,

            p_motivo: motivoEliminacion

        }

    );


    if (error) throw error;


    return Number(data ?? 0);

}

    // ==========================================
    // OBTENER INDICADORES
    // ==========================================

    async indicadores(

        empresa: string

    ): Promise<IndicadoresMarketplace> {


        this.validarEmpresa(empresa);


        const { data, error } = await this.c.rpc(

            'indicadores_marketplace',

            {

                p_empresa: empresa

            }

        );


        if (error) throw error;


        const resultado =
            data as Partial<IndicadoresMarketplace>;


        return {

            total:
                Number(resultado?.total ?? 0),

            pendientes:
                Number(resultado?.pendientes ?? 0),

            enviados:
                Number(resultado?.enviados ?? 0),

            entregados:
                Number(resultado?.entregados ?? 0),

            facturados:
                Number(resultado?.facturados ?? 0),

            cancelados:
                Number(resultado?.cancelados ?? 0)

        };

    }


    // ==========================================
    // EXPORTAR LISTADO COMPLETO
    // ==========================================

    async listarCompleto(

        filtros: FiltrosSellerMarketplace

    ): Promise<PedidoMarketplace[]> {


        const registros: PedidoMarketplace[] = [];


        const limite = 100;


        for (let pagina = 0; ; pagina++) {


            const resultado = await this.listar(

                filtros,

                pagina,

                limite

            );


            registros.push(
                ...resultado.registros
            );


            if (
                resultado.registros.length < limite ||
                registros.length >= resultado.total
            ) {

                break;

            }

        }


        return registros;

    }


    // ==========================================
    // VALIDAR EMPRESA
    // ==========================================

    private validarEmpresa(

        empresa: string

    ): void {


        const empresas: readonly string[] =
            EMPRESAS_MARKETPLACE;


        if (!empresas.includes(empresa)) {

            throw new Error(
                'Selecciona una empresa válida.'
            );

        }

    }


    // ==========================================
    // NORMALIZAR BUSQUEDA
    // ==========================================

    private normalizarBusqueda(

        valor: string

    ): string {


        return (valor ?? '')

            .trim()

            .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ ._-]/g, '')

            .slice(0, 100);

    }


    // ==========================================
    // RANGO DEL DIA ACTUAL EN PERU
    // ==========================================

    private rangoHoyPeru(): {

        desde: string;

        hasta: string;

    } {


        const partes = new Intl.DateTimeFormat(

            'en-CA',

            {

                timeZone: 'America/Lima',

                year: 'numeric',

                month: '2-digit',

                day: '2-digit'

            }

        ).formatToParts(new Date());


        const anio = partes.find(

            p => p.type === 'year'

        )!.value;


        const mes = partes.find(

            p => p.type === 'month'

        )!.value;


        const dia = partes.find(

            p => p.type === 'day'

        )!.value;


        const hoy = `${anio}-${mes}-${dia}`;


        const siguiente = new Date(

            Date.UTC(

                Number(anio),

                Number(mes) - 1,

                Number(dia) + 1

            )

        ).toISOString().slice(0, 10);


        return {

            desde:
                `${hoy}T00:00:00-05:00`,

            hasta:
                `${siguiente}T00:00:00-05:00`

        };

    }
// ==========================================
// SINCRONIZAR PEDIDOS FALABELLA API
// ==========================================

async sincronizarFalabella(
    empresa: string
): Promise<number> {

    this.validarEmpresa(empresa);

    const {
        data: { session },
        error: errorSesion
    } = await this.c.auth.getSession();

    if (errorSesion || !session?.access_token) {

        throw new Error(
            'No existe una sesión activa.'
        );

    }

    const { data, error } =
        await this.c.functions.invoke(

            'sincronizar-falabella',

            {

                headers: {

                    Authorization:
                        `Bearer ${session.access_token}`

                },

                body: {

                    empresa: empresa

                }

            }

        );

    if (error) throw error;

    if (data?.ok !== true) {

        throw new Error(

            data?.mensaje ||
            'No se pudo sincronizar con Falabella.'

        );

    }

    return Number(
        data.registros_guardados ?? 0
    );

}

}
