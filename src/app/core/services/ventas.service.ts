
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
    Venta,
    VentaInput,
    MedioPago,
    CanalVenta,
    EstadoDevolucion,
    TipoVenta,
    EstadoEntrega,
    CierreVentaInput,
    VentaSerieInput,
    normalizarSerie,
    hoyPeru
} from '../models/venta.model';


// ==========================================
// FILTROS DE VENTAS
// ==========================================

export type TipoFechaVenta =
    'VENTA' |
    'PROGRAMADA' |
    'REAL' |
    'ACTUALIZACION';

export interface FiltrosVentas {

    canal?: CanalVenta | '';

    tipo?: TipoVenta | '';

    estado?: EstadoEntrega | 'NOTA DE CREDITO' | '';

    desde?: string;

    hasta?: string;

    buscar?: string;

    tipoFecha?: TipoFechaVenta;

}

export interface IndicadoresVentas {
    entregados: number;
    pendientes: number;
    unidades: number;
    vencidas: number;
}

@Injectable({
    providedIn: 'root'
})
export class VentasService {

    private readonly c =
        inject(SupabaseService).client;


    // ==========================================
    // CAMPOS DE CONSULTA GENERAL
    // ==========================================

    private readonly campos = `
        *,
        items:venta_items(*),
        abonos:venta_abonos(*)
    `;


    // ==========================================
    // CAMPOS DEL DETALLE CON SERIES
    // ==========================================

    private readonly camposDetalle = `
        *,
        items:venta_items(
            *,
            series:venta_item_series(*)
        ),
        abonos:venta_abonos(*)
    `;


    // Filtros compartidos por el listado y los indicadores.
    private consultaVentas<Campos extends string>(
        filtros: FiltrosVentas,
        excluirFalabella: boolean,
        campos: Campos,
        contar = false
    ) {
        let query = this.c
            .from('ventas')
            .select(
                campos,
                contar ? { count: 'exact' } : undefined
            )
            .eq('eliminado', false);


        if (excluirFalabella) {

            query = query.neq(
                'canal',
                'SAGA FALABELLA'
            );

        }


        if (filtros.canal) {

            query = query.eq(
                'canal',
                filtros.canal
            );

        }


        // FILTRO POR TIPO

        if (filtros.tipo) {

            query = query.eq(
                'tipo',
                filtros.tipo
            );

        }


        // FILTRO POR ESTADO DE ENTREGA
if (filtros.estado === 'NOTA DE CREDITO') {

    query = query
        .eq('estado_entrega', 'CANCELADO')
        .not('nota_credito_at', 'is', null);

} else if (filtros.estado === 'CANCELADO') {

    query = query
        .eq('estado_entrega', 'CANCELADO')
        .is('nota_credito_at', null);

} else if (filtros.estado) {

    query = query.eq(
        'estado_entrega',
        filtros.estado
    );

}


        // ==========================================
        // FILTRO POR TIPO DE FECHA
        // ==========================================

        const tipoFecha = filtros.tipoFecha ?? 'VENTA';

        const campoFecha =
            tipoFecha === 'PROGRAMADA'
                ? 'fecha_entrega'
                : tipoFecha === 'REAL'
                    ? 'fecha_entregado'
                    : tipoFecha === 'ACTUALIZACION'
                        ? 'actualizado_at'
                        : 'fecha_venta';

        const fechaConHora = tipoFecha === 'REAL' || tipoFecha === 'ACTUALIZACION';


        // ENTREGA REAL: SOLO EQUIPOS ENTREGADOS

        if (tipoFecha === 'REAL') {

            query = query

                .eq('estado_entrega', 'ENTREGADO')

                .not('fecha_entregado', 'is', null);

        }


        // FECHA INICIAL

        if (filtros.desde) {

            query = query.gte(

                campoFecha,

                fechaConHora

                    ? `${filtros.desde}T00:00:00-05:00`

                    : filtros.desde

            );

        }


        // FECHA FINAL

        if (filtros.hasta) {

            if (fechaConHora) {

                const siguiente = new Date(

                    `${filtros.hasta}T00:00:00Z`

                );

                siguiente.setUTCDate(

                    siguiente.getUTCDate() + 1

                );

                const fechaSiguiente = siguiente

                    .toISOString()

                    .slice(0, 10);

                query = query.lt(

                    campoFecha,

                    `${fechaSiguiente}T00:00:00-05:00`

                );

            } else {

                query = query.lte(

                    campoFecha,

                    filtros.hasta

                );

            }

        }


        // ======================================
        // BUSCADOR GENERAL
        // ======================================

        const texto = (filtros.buscar || '')
            .trim()
            .replace(/[,%_*()."\\]/g, '')
            .slice(0, 100);

        if (texto) {

            const condiciones = [

                `nombres.ilike.%${texto}%`,

                `apellidos.ilike.%${texto}%`,

                `documento.ilike.%${texto}%`,

                `numero_orden.ilike.%${texto}%`,

                `responsable.ilike.%${texto}%`

            ];

            if (/^\d{1,12}$/.test(texto)) {

                condiciones.push(
                    `numero.eq.${Number(texto)}`
                );

            }

            query = query.or(
                condiciones.join(',')
            );

        }


        return { query, campoFecha };
    }


    // ==========================================
    // LISTAR VENTAS CON FILTROS
    // ==========================================
async registrarNotaCredito(
    ventaId: string,
    fecha: string,
    motivo: string,
    devolucion: EstadoDevolucion,
    abonadoEsperado: number
): Promise<string> {

    const { data, error } = await this.c.rpc(
        'registrar_nota_credito_venta',
        {
            p_venta_id: ventaId,
            p_fecha: fecha,
            p_motivo: motivo.trim(),
            p_devolucion: devolucion,
            p_abonado_esperado: abonadoEsperado
        }
    );

    if (error) throw error;

    return data as string;
}
async cancelarVenta(
    ventaId: string,
    motivo: string,
    abonadoEsperado: number
): Promise<string> {

    const { data, error } = await this.c.rpc(
        'cancelar_venta',
        {
            p_venta_id: ventaId,
            p_motivo: motivo.trim(),
            p_abonado_esperado: abonadoEsperado
        }
    );

    if (error) throw error;

    return data as string;
}
    async listar(

        filtros: FiltrosVentas = {},

        pagina: number = 0,

        limite: number = 10,

        excluirFalabella: boolean = false,

        orden: 'numero_desc' | 'fecha_venta_asc' | 'fecha_venta_desc'

    ): Promise<{
        registros: Venta[];
        total: number;
    }> {

        let { query, campoFecha } = this.consultaVentas(
            filtros, excluirFalabella, this.campos, true
        );


        // ======================================
        // PAGINACION
        // ======================================

        const tamano = Math.min(
            100,
            Math.max(1, Math.floor(limite))
        );

        const inicio =
            Math.max(0, Math.floor(pagina)) * tamano;

        const fin =
            inicio + tamano - 1;


        // ==========================================
        // ORDENAMIENTO ANTES DE PAGINAR
        // ==========================================

        if (orden === 'fecha_venta_asc') {

            query = query

                .order(campoFecha, {

                    ascending: true,

                    nullsFirst: false

                })

                .order('numero', {

                    ascending: true

                })

                .order('id', {

                    ascending: true

                });

        } else if (orden === 'fecha_venta_desc') {

            query = query

                .order(campoFecha, {

                    ascending: false,

                    nullsFirst: false

                })

                .order('numero', {

                    ascending: false

                })

                .order('id', {

                    ascending: false

                });

        } else {

            query = query

                .order('numero', {

                    ascending: false

                })

                .order('id', {

                    ascending: false

                });

        }

        const { data, error, count } = await query.range(inicio, fin);


        if (error) throw error;


        return {

            registros: (data || []) as Venta[],

            total: count || 0

        };

    }

    // ==========================================
    // INDICADORES DE TODOS LOS REGISTROS FILTRADOS
    // ==========================================

    async obtenerIndicadores(
        filtros: FiltrosVentas,
        excluirFalabella = false
    ): Promise<IndicadoresVentas> {
        const indicadores: IndicadoresVentas = {
            entregados: 0,
            pendientes: 0,
            unidades: 0,
            vencidas: 0
        };
        const hoy = hoyPeru();
        let ultimoId: string | null = null;

        // Leer por bloques, sin depender del límite de filas del listado.
        // Solo se solicitan las columnas necesarias; no se descargan abonos.
        while (true) {
            const { query } = this.consultaVentas(
                filtros, excluirFalabella, 'id,estado_entrega,fecha_entrega'
            );
            let bloque = query
                .neq('estado_entrega', 'CANCELADO')
                .order('id', { ascending: true })
                .limit(100);

            if (ultimoId !== null) bloque = bloque.gt('id', ultimoId);

            const { data, error } = await bloque;
            if (error) throw error;

            const ventas = (data || []) as unknown as Pick<
                Venta, 'id' | 'estado_entrega' | 'fecha_entrega'
            >[];
            if (!ventas.length) break;

            for (const venta of ventas) {
                if (venta.estado_entrega === 'ENTREGADO') {
                    indicadores.entregados++;
                } else if (venta.estado_entrega === 'PENDIENTE') {
                    indicadores.pendientes++;
                    if (venta.fecha_entrega && venta.fecha_entrega < hoy) {
                        indicadores.vencidas++;
                    }
                }
            }

            // Consultar los productos por separado para no truncar los
            // artículos de una venta por el límite de filas de Supabase.
            const ids = ventas.map(v => v.id);
            let ultimoItem: string | null = null;

            while (true) {
                let consultaItems = this.c.from('venta_items')
                    .select('id,cantidad')
                    .in('venta_id', ids)
                    .order('id', { ascending: true })
                    .limit(500);

                if (ultimoItem !== null) {
                    consultaItems = consultaItems.gt('id', ultimoItem);
                }

                const respuesta = await consultaItems;
                if (respuesta.error) throw respuesta.error;

                const items = (respuesta.data || []) as unknown as {
                    id: string;
                    cantidad: number | string;
                }[];
                if (!items.length) break;

                for (const item of items) {
                    const cantidad = Number(item.cantidad);
                    if (!Number.isSafeInteger(cantidad) || cantidad < 1) {
                        throw new Error('Se encontraron cantidades de productos inválidas.');
                    }
                    indicadores.unidades += cantidad;
                }

                ultimoItem = items[items.length - 1].id;
            }

            ultimoId = ventas[ventas.length - 1].id;
        }

        return indicadores;
    }


    // ==========================================
    // CONSULTAR ARTICULOS POR UNIDAD
    // ==========================================

    async eliminarSeleccionados(ids: string[], motivo: string): Promise<number> {
        const seleccion = [...new Set(ids)];
        const texto = motivo.trim();
        if (seleccion.length < 1 || seleccion.length > 100 ||
            texto.length < 1 || texto.length > 1000) {
            throw new Error('Revisa la selección y el motivo de eliminación.');
        }
        const { data, error } = await this.c.rpc('eliminar_ventas', {
            p_ids: seleccion,
            p_motivo: texto
        });
        if (error) throw error;
        return Number(data);
    }

    async listarArticulosSeleccionados(

        ids: string[]

    ): Promise<{
        nombre: string;
        precio: number;
    }[]> {

        const seleccion = [
            ...new Set(ids.filter(id => !!id))
        ];

        if (!seleccion.length) {
            return [];
        }

        if (seleccion.length > 100) {

            throw new Error(
                'Selecciona como máximo 100 ventas.'
            );

        }

        const registros: {
            venta_id: string;
            nombre: string;
            cantidad: number;
            precio: number;
            posicion: number;
        }[] = [];

        const limite = 500;

        let inicio = 0;

        // CONSULTAR ARTICULOS SELECCIONADOS

        while (true) {

            const { data, error } = await this.c

                .from('venta_items')

                .select(`
                venta_id,
                nombre,
                cantidad,
                precio,
                posicion
            `)

                .in('venta_id', seleccion)

                .order('venta_id', {
                    ascending: true
                })

                .order('posicion', {
                    ascending: true
                })

                .order('id', {
                    ascending: true
                })

                .range(
                    inicio,
                    inicio + limite - 1
                );

            if (error) throw error;

            if (!data?.length) break;

            registros.push(...data);

            inicio += data.length;

        }

        // CONSERVAR EL ORDEN DEL LISTADO DE VENTAS

        const orden = new Map(
            seleccion.map((id, i) => [id, i])
        );

        registros.sort((a, b) =>

            (orden.get(a.venta_id) ?? 0) -
            (orden.get(b.venta_id) ?? 0) ||

            (a.posicion ?? 0) -
            (b.posicion ?? 0)

        );

        // DESGLOSAR CADA ARTICULO POR UNIDAD

        const articulos: {
            nombre: string;
            precio: number;
        }[] = [];

        for (const item of registros) {

            const cantidad = Number(item.cantidad);

            const precio = Number(item.precio);

            if (

                !Number.isInteger(cantidad) ||
                cantidad < 1 ||
                item.precio == null ||
                !Number.isFinite(precio) ||
                precio < 0

            ) {

                throw new Error(
                    'Se encontraron datos de artículos inválidos.'
                );

            }

            for (let unidad = 0; unidad < cantidad; unidad++) {

                articulos.push({

                    nombre: item.nombre,

                    precio: precio

                });

            }

        }

        return articulos;

    }
    // ==========================================
    // CONSULTAR DETALLE DE VENTA
    // ==========================================

    async detalle(id: string): Promise<Venta> {

        const { data, error } = await this.c

            .from('ventas')

            .select(this.camposDetalle)

            .eq('eliminado', false)
            .eq('id', id)

            .single();


        if (error) throw error;


        const venta = data as Venta;


        // ORDENAR PRODUCTOS

        venta.items = (venta.items || []).sort(

            (a, b) =>
                (a.posicion || 0) -
                (b.posicion || 0)

        );


        // ORDENAR SERIES POR UNIDAD

        for (const item of venta.items) {

            item.series = (item.series || []).sort(

                (a, b) =>
                    a.unidad - b.unidad

            );

        }


        // ORDENAR ABONOS

        venta.abonos = (venta.abonos || []).sort(

            (a, b) =>
                a.creado_at.localeCompare(b.creado_at)

        );


        return venta;

    }


    // ==========================================
    // REGISTRAR NUEVA VENTA O SEPARACION
    // ==========================================

    async crear(
        venta: VentaInput
    ): Promise<string> {

        const { data, error } = await this.c

            .rpc(
                'crear_venta',
                {
                    p: venta
                }
            );


        if (error) throw error;


        return data as string;

    }


    // ==========================================
    // PREPARAR NUMEROS DE SERIE
    // ==========================================

    private prepararSeries(

        series: VentaSerieInput[]

    ): VentaSerieInput[] {

        return series.map(s => ({

            venta_item_id: s.venta_item_id,

            unidad: s.unidad,

            serie: normalizarSerie(s.serie)

        }));

    }


    // ==========================================
    // REGISTRAR ABONO ADICIONAL Y CIERRE
    // ==========================================

    async registrarAbono(

        ventaId: string,

        monto: number,

        medio: MedioPago,

        operacion: string = '',

        cierre: CierreVentaInput | null = null

    ): Promise<string> {


        const { data, error } = await this.c

            .rpc(

                'registrar_abono_venta',

                {

                    p_venta_id: ventaId,

                    p_monto: monto,

                    p_medio: medio,

                    p_operacion:
                        operacion.trim() || null,

                    p_metodo_entrega:
                        cierre?.metodo_entrega || null,

                    p_agencia_envio:
                        cierre?.metodo_entrega === 'AGENCIA'
                            ? cierre.agencia_envio || null
                            : null,

                    p_agencia_otra:
                        cierre?.metodo_entrega === 'AGENCIA' &&
                            cierre?.agencia_envio === 'OTROS'
                            ? cierre.agencia_otra.trim() || null
                            : null,

                    p_observaciones_cierre:
                        cierre?.observaciones_cierre.trim() || null

                }

            );


        if (error) throw error;


        return data as string;

    }


    // ==========================================
    // REGISTRAR ABONO CON NUMEROS DE SERIE
    // ==========================================

    async registrarAbonoSinEntrega(
        ventaId: string, monto: number, medio: MedioPago,
        operacion: string, saldoEsperado: number
    ): Promise<string> {
        const { data, error } = await this.c.rpc('registrar_abono_venta_sin_entrega', {
            p_venta_id: ventaId,
            p_monto: monto,
            p_medio: medio,
            p_operacion: operacion.trim() || null,
            p_saldo_esperado: saldoEsperado
        });
        if (error) throw error;
        return data as string;
    }

    async registrarAbonoConSeries(

        ventaId: string,

        monto: number,

        medio: MedioPago,

        operacion: string = '',

        cierre: CierreVentaInput | null = null

    ): Promise<string> {


        const { data, error } = await this.c

            .rpc(

                'registrar_abono_venta_con_series',

                {

                    p_venta_id: ventaId,

                    p_monto: monto,

                    p_medio: medio,

                    p_operacion:
                        operacion.trim() || null,


                    // DATOS DE CIERRE

                    p_metodo_entrega:
                        cierre?.metodo_entrega || null,

                    p_agencia_envio:
                        cierre?.metodo_entrega === 'AGENCIA'
                            ? cierre.agencia_envio || null
                            : null,

                    p_agencia_otra:
                        cierre?.metodo_entrega === 'AGENCIA' &&
                            cierre?.agencia_envio === 'OTROS'
                            ? cierre.agencia_otra.trim() || null
                            : null,


                    // NUMEROS DE SERIE

                    p_series: this.prepararSeries(
                        cierre?.series || []
                    )

                }

            );


        if (error) throw error;


        return data as string;

    }


    // ==========================================
    // CONFIRMAR ENTREGA ORIGINAL
    // ==========================================

    async confirmarEntrega(

        ventaId: string

    ): Promise<void> {

        const { error } = await this.c

            .rpc(

                'confirmar_entrega_venta',

                {

                    p_venta_id: ventaId

                }

            );


        if (error) throw error;

    }


async confirmarEntregaConSeries(
    ventaId: string,
    series: VentaSerieInput[] = [],
    fechaEntrega?: string
): Promise<void> {
    const argumentos = {
        p_venta_id: ventaId,
        p_series: this.prepararSeries(series)
    };

    const respuesta = fechaEntrega === undefined
        ? await this.c.rpc('confirmar_entrega_venta_con_series', argumentos)
        : await this.c.rpc('confirmar_entrega_venta_con_series_fecha', {
            ...argumentos,
            p_fecha_entrega: fechaEntrega
        });

    if (respuesta.error) throw respuesta.error;
}


 async confirmarEntregaPendiente(
    ventaId: string,
    series: VentaSerieInput[],
    cierre: CierreVentaInput,
    fechaEntrega?: string
): Promise<void> {
    const argumentos = {
        p_venta_id: ventaId,
        p_series: this.prepararSeries(series),
        p_metodo_entrega: cierre.metodo_entrega,
        p_agencia_envio: cierre.agencia_envio || null,
        p_agencia_otra: cierre.agencia_otra.trim() || null
    };

    const respuesta = fechaEntrega === undefined
        ? await this.c.rpc('confirmar_entrega_venta_pendiente', argumentos)
        : await this.c.rpc('confirmar_entrega_venta_pendiente_fecha', {
            ...argumentos,
            p_fecha_entrega: fechaEntrega
        });

    if (respuesta.error) throw respuesta.error;
}


    // ==========================================
// AMPLIAR FECHA PROGRAMADA DE ENTREGA
// ==========================================

async ampliarFechaEntrega(

    cambios: {

        id: string;

        fecha_anterior: string;

    }[],

    nuevaFecha: string

): Promise<number> {

    if (!cambios.length || cambios.length > 100) {

        throw new Error(

            'Selecciona entre 1 y 100 registros.'

        );

    }


    if (!/^\d{4}-\d{2}-\d{2}$/.test(nuevaFecha)) {

        throw new Error(

            'Selecciona una fecha de entrega válida.'

        );

    }


    const { data, error } = await this.c.rpc(

        'ampliar_fecha_entrega_ventas',

        {

            p_cambios: cambios,

            p_nueva_fecha: nuevaFecha

        }

    );


    if (error) throw error;


    if (

        typeof data !== 'number' ||

        data !== cambios.length

    ) {

        throw new Error(

            'No fue posible verificar la actualización. Actualiza el listado.'

        );

    }


    return data;

}

}
