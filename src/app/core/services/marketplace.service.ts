import {
    filtrosIniciales,
    obtenerRango,
    sumarDias
} from '../models/reporte.model';
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
    PedidoMarketplace,
    FiltrosMarketplace,
    ResultadoMarketplace,
    EntregaMarketplaceInput,
    IndicadoresMarketplace,
    EMPRESAS_MARKETPLACE,
    normalizarSerie,
    serieValida
} from '../models/marketplace.model';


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
    // LISTAR PEDIDOS
    // ==========================================

    async listar(

        filtros: FiltrosMarketplace,

        pagina: number,

        limite: number

    ): Promise<ResultadoMarketplace> {


        this.validarEmpresa(filtros.empresa);


        const desde = pagina * limite;

        const hasta = desde + limite - 1;


        let query = this.c

            .from(this.tabla)

            .select('*', {
                count: 'exact'
            })

            .eq('empresa', filtros.empresa)

            .eq('canal', this.canal)

            .order('fecha_actualizacion', {
                ascending: false
            })
            

            .order('id', {
                ascending: false
            });


        // ======================================
        // FILTRO POR ESTADO
        // ======================================

        if (
            filtros.estado &&
            filtros.estado !== 'TODOS'
        ) {

            query = query.eq(

                'estado',

                filtros.estado

            );

        }


        // ======================================
        // FILTRO POR FECHA - HORARIO PERU
        // ======================================

        if (filtros.fecha === 'HOY') {


            const rango = this.rangoHoyPeru();


            query = query

                .gte(
                    'fecha_actualizacion',
                    rango.desde
                )

                .lt(
                    'fecha_actualizacion',
                    rango.hasta
                );

        }


// ======================================
// FILTRO POR FECHA DE COMPRA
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


if (rangoCompra.desde) {

    query = query.gte(

        'fecha_compra',

        `${rangoCompra.desde}T00:00:00-05:00`

    );

}


if (rangoCompra.hasta) {

    query = query.lt(

        'fecha_compra',

        `${sumarDias(rangoCompra.hasta, 1)}T00:00:00-05:00`

    );

}

        // ======================================
        // BUSQUEDA
        // ======================================

        const buscar = this.normalizarBusqueda(
            filtros.buscar
        );


        if (buscar) {

            const patron = `" %${buscar}% "`
                .replace(/^" /, '"')
                .replace(/ "$/, '"');

            query = query.or(

                `sku.ilike.${patron},` +

                `numero_pedido.ilike.${patron},` +

                `articulo.ilike.${patron},` +

                `serie.ilike.${patron}`

            );

        }


        // ======================================
        // PAGINACION
        // ======================================

        const { data, error, count } =
            await query.range(desde, hasta);


        if (error) throw error;


        return {

            registros:
                (data ?? []) as PedidoMarketplace[],

            total:
                count ?? 0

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

            .single();


        if (error) throw error;


        return data as PedidoMarketplace;

    }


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

                String(
                    row['Item id'] ?? ''
                ).trim(),


            'SKU del vendedor':

                String(
                    row['SKU del vendedor'] ?? ''
                ).trim(),


            'Fecha de creacion':

                String(
                    row['Fecha de creacion'] ?? ''
                ).trim(),


            'N° orden':

                String(
                    row['N° orden'] ?? ''
                ).trim(),


            'Orden id':

                String(
                    row['Orden id'] ?? ''
                ).trim(),


            'Producto':

                String(
                    row['Producto'] ?? ''
                ).trim(),


            'Fecha limite de despacho':

                String(
                    row['Fecha limite de despacho'] ?? ''
                ).trim(),


            'Estado':

                String(
                    row['Estado'] ?? ''
                ).trim()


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
    // REGISTRAR SERIE Y CONFIRMAR ENTREGA
    // ==========================================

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

        filtros: FiltrosMarketplace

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

}
