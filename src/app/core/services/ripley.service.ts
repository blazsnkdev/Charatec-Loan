import { inject, Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
    filtrosIniciales,
    obtenerRango,
    fechaActualPeru
} from '../models/reporte.model';
import {
    PedidoMarketplace,
    FiltrosMarketplace,
    FiltrosRipley,
    ResultadoMarketplace,
    EntregaMarketplaceInput,
    IndicadoresMarketplace,
    RegistroManualRipleyInput,
    normalizarSerie,
    serieValida
} from '../models/marketplace.model';

@Injectable({
    providedIn: 'root'
})
export class RipleyService {


    // ==========================================
    // CONFIGURACION
    // ==========================================

    private readonly c = inject(SupabaseService).client;
    private readonly tabla = 'marketplace_pedidos';
    readonly empresa = 'CHARATEC' as const;
    readonly canal = 'RIPLEY' as const;


    // ==========================================
    // LISTAR PEDIDOS RIPLEY
    // ==========================================

    async listar(

        filtros: FiltrosMarketplace,
        pagina: number,
        limite: number

    ): Promise<ResultadoMarketplace> {

        this.validarEmpresa(filtros.empresa);

        if (
            !Number.isInteger(pagina) ||
            pagina < 0 ||
            !Number.isInteger(limite) ||
            limite < 1 ||
            limite > 100
        ) {

            throw new Error('Paginación inválida.');

        }


        if (
            filtros.periodoCompra === 'PERSONALIZADO' &&
            (!filtros.desde || !filtros.hasta)
        ) {

            throw new Error('Completa el rango de fechas.');

        }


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

            throw new Error('Rango de fechas inválido.');

        }

const { data, error } = await this.c.rpc(

    'listar_pedidos_ripley_orden',

    {

        p_empresa: this.empresa,
        p_estado: filtros.estado || 'TODOS',
        p_periodo_envio: filtros.fecha || 'TODOS',
        p_buscar: (filtros.buscar || '')
            .trim()
            .slice(0, 100),
        p_compra_desde:
            rangoCompra.desde || null,
        p_compra_hasta:
            rangoCompra.hasta || null,
        p_pagina: pagina,
        p_limite: limite,
        p_orden_compra:
            filtros.ordenCompra ?? 'DESC'
    }

);
        if (error) throw error;

        const resultado =
            data as ResultadoMarketplace | null;

        return {

            registros: resultado?.registros ?? [],

            total: Number(resultado?.total ?? 0)

        };

    }

// ==========================================
// LISTAR PEDIDOS RIPLEY CON FILTROS DINAMICOS
// ==========================================

async listarFiltrado(

    filtros: FiltrosRipley,

    pagina: number,

    limite: number

): Promise<ResultadoMarketplace> {

    this.validarEmpresa(filtros.empresa);


    // VALIDAR PAGINACION

    if (

        !Number.isInteger(pagina) ||

        pagina < 0 ||

        !Number.isInteger(limite) ||

        limite < 1 ||

        limite > 100

    ) {

        throw new Error('Paginación inválida.');

    }


    // VALIDAR RANGO DE FECHAS

    if (filtros.periodo === 'PERSONALIZADO') {

        if (!filtros.desde || !filtros.hasta) {

            throw new Error(
                'Completa el rango de fechas.'
            );

        }


        if (filtros.desde > filtros.hasta) {

            throw new Error(
                'Rango de fechas inválido.'
            );

        }

    }


    // CONSULTAR SUPABASE

    const { data, error } = await this.c.rpc(

        'listar_pedidos_ripley_filtros',

        {

            p_empresa: this.empresa,

            p_estado: filtros.estado || 'TODOS',

            p_tipo_fecha: filtros.tipoFecha,

            p_periodo: filtros.periodo,

            p_buscar: (filtros.buscar || '')
                .trim()
                .slice(0, 100),

            p_desde:
                filtros.periodo === 'PERSONALIZADO'
                    ? filtros.desde || null
                    : null,

            p_hasta:
                filtros.periodo === 'PERSONALIZADO'
                    ? filtros.hasta || null
                    : null,

            p_mes: filtros.mes,

            p_anio: filtros.anio,

            p_pagina: pagina,

            p_limite: limite,

            p_orden: filtros.ordenCompra || 'DESC'

        }

    );


    if (error) throw error;


    // RESULTADO DE LA CONSULTA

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
    // CONSULTAR DETALLE
    // ==========================================

    async detalle(

        id: string,

        empresa: string = this.empresa

    ): Promise<PedidoMarketplace> {

        this.validarEmpresa(empresa);

        const { data, error } = await this.c

            .from(this.tabla)

            .select('*')

            .eq('id', id)

            .eq('empresa', this.empresa)

            .eq('canal', this.canal)

            .eq('eliminado', false)

            .single();

        if (error) throw error;

        return data as PedidoMarketplace;

    }


    // ==========================================
    // REGISTRO MANUAL RIPLEY
    // ==========================================

async registrarManual(

    pedido: RegistroManualRipleyInput

): Promise<number> {

    this.validarEmpresa(pedido.empresa);

    if (pedido.canal !== this.canal) {

        throw new Error('Canal inválido.');

    }

    // DATOS DEL PEDIDO

    const numeroPedido =
        pedido.numero_pedido
            .trim()
            .replace(/^#\s*/, '')
            .toUpperCase();

        const estadoMarketplace =
            pedido.estado_marketplace.trim();

        const observaciones =
            pedido.observaciones?.trim() || '';

        const fechaEnvio =
            pedido.fecha_envio?.trim() || null;
        const fechaLimiteDespacho =
            pedido.tiempo_envio_prometido?.trim() || null;


        if (
            !/^[A-Z0-9][A-Z0-9-]{0,99}$/
                .test(numeroPedido)
        ) {

            throw new Error(
                'Ingresa un número de pedido Ripley válido.'
            );

        }


        if (
            !['pendiente', 'enviado', 'cancelado']
                .includes(estadoMarketplace.toLowerCase())
        ) {

            throw new Error(
                'Selecciona un estado válido.'
            );

        }


        // ==========================================
        // VALIDAR FECHAS
        // ==========================================

        const hoy = fechaActualPeru();

        // FECHA DE VENTA

        if (
            !this.fechaValida(pedido.fecha_compra) ||
            pedido.fecha_compra > hoy
        ) {

            throw new Error(
                'Ingresa una fecha de venta válida.'
            );

        }


        // FECHA LIMITE DE DESPACHO

        if (fechaLimiteDespacho) {

            if (!this.fechaValida(fechaLimiteDespacho)) {

                throw new Error(
                    'Fecha límite de despacho inválida.'
                );

            }

            if (fechaLimiteDespacho < pedido.fecha_compra) {

                throw new Error(
                    'La fecha límite de despacho no puede ser anterior a la venta.'
                );

            }

        }


        // FECHA REAL DE ENVIO

        if (fechaEnvio) {

            if (!this.fechaValida(fechaEnvio)) {

                throw new Error(
                    'Fecha real de envío inválida.'
                );

            }

            if (fechaEnvio < pedido.fecha_compra) {

                throw new Error(
                    'El envío no puede ser anterior a la venta.'
                );

            }

            if (fechaEnvio > hoy) {

                throw new Error(
                    'La fecha real de envío no puede ser futura.'
                );

            }

        }


        // VALIDAR ESTADO DEL PEDIDO

        if (
            estadoMarketplace.toLowerCase() === 'enviado' &&
            !fechaEnvio
        ) {

            throw new Error(
                'Ingresa la fecha real de envío.'
            );

        }

        if (
            estadoMarketplace.toLowerCase() === 'pendiente' &&
            fechaEnvio
        ) {

            throw new Error(
                'El pedido pendiente no debe tener un envío registrado.'
            );

        }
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
                'Agrega entre 1 y 100 productos.'
            );

        }

        let totalUnidades = 0;


        const productos = pedido.productos.map(producto => {

            const sku =
                producto.sku.trim().toUpperCase();

            const articulo =
                producto.articulo.trim();

            const cantidad =
                Number(producto.cantidad);

            const precio =
                producto.precio_unitario === null
                    ? null
                    : Number(producto.precio_unitario);


            if (!sku || sku.length > 150) {

                throw new Error(
                    'Ingresa un SKU válido.'
                );

            }


            if (!articulo || articulo.length > 1000) {

                throw new Error(
                    'Ingresa el nombre del artículo.'
                );

            }


            if (
                !Number.isInteger(cantidad) ||
                cantidad < 1 ||
                cantidad > 100
            ) {

                throw new Error(
                    'La cantidad debe estar entre 1 y 100.'
                );

            }


            if (
                precio !== null &&
                (
                    !Number.isFinite(precio) ||
                    precio <= 0 ||
                    precio >= 1000000000000 ||
                    !/^\d{1,12}(\.\d{1,2})?$/
                        .test(String(precio))
                )
            ) {

                throw new Error(
                    `Precio inválido para ${articulo}.`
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


        if (totalUnidades > 500) {

            throw new Error(
                'El pedido no puede superar 500 unidades.'
            );

        }


        // REGISTRAR EN SUPABASE

        const { data, error } = await this.c.rpc(

            'registrar_pedido_ripley',

            {

                p: {

                    empresa: this.empresa,

                    canal: this.canal,

                    numero_pedido: numeroPedido,

                    fecha_compra: pedido.fecha_compra,

                    tiempo_envio_prometido: fechaLimiteDespacho,

                    fecha_envio: fechaEnvio,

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
        const { data, error } = await this.c.rpc('modificar_series_ripley', {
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

        const serie = normalizarSerie(pedido.serie);

        if (!serieValida(serie)) {

            throw new Error(
                'Ingresa un número de serie válido.'
            );

        }


        const { data, error } = await this.c.rpc(

            'registrar_entrega_ripley',

            {

                p_id: pedido.id,

                p_empresa: this.empresa,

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

        const seleccion =
            this.validarSeleccion(ids);


        const { data, error } = await this.c.rpc(

            'facturar_pedidos_ripley',

            {

                p_empresa: this.empresa,

                p_ids: seleccion

            }

        );

        if (error) throw error;

        return Number(data ?? 0);

    }


    // ==========================================
    // ELIMINACION LOGICA
    // ==========================================

    async eliminarPedidos(

        empresa: string,

        ids: string[],

        motivo: string

    ): Promise<number> {

        this.validarEmpresa(empresa);

        const seleccion =
            this.validarSeleccion(ids);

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

            'eliminar_pedidos_ripley',

            {

                p_empresa: this.empresa,

                p_ids: seleccion,

                p_motivo: motivoEliminacion

            }

        );

        if (error) throw error;

        return Number(data ?? 0);

    }


    // ==========================================
    // INDICADORES RIPLEY
    // ==========================================

    async indicadores(

        empresa: string = this.empresa

    ): Promise<IndicadoresMarketplace> {

        this.validarEmpresa(empresa);


        const { data, error } = await this.c.rpc(

            'indicadores_ripley',

            {

                p_empresa: this.empresa

            }

        );

        if (error) throw error;

        const resultado =
            data as Partial<IndicadoresMarketplace> | null;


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
    // LISTADO COMPLETO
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

            registros.push(...resultado.registros);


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

    private validarEmpresa(empresa: string): void {

        if (empresa !== this.empresa) {

            throw new Error(
                'Ripley pertenece únicamente a CHARATEC.'
            );

        }

    }


    // ==========================================
    // VALIDAR SELECCION
    // ==========================================

    private validarSeleccion(ids: string[]): string[] {

        const seleccion = [

            ...new Set(ids.filter(id => !!id))

        ];

        if (
            seleccion.length < 1 ||
            seleccion.length > 500
        ) {

            throw new Error(
                'Selecciona entre 1 y 500 pedidos.'
            );

        }

        return seleccion;

    }


    // ==========================================
    // VALIDAR FECHA
    // ==========================================

    private fechaValida(valor: string): boolean {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

            return false;

        }

        const fecha = new Date(
            `${valor}T00:00:00Z`
        );

        return Number.isFinite(fecha.getTime()) &&
            fecha.toISOString().slice(0, 10) === valor;

    }

}
