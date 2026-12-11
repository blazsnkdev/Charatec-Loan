
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
    Movimiento,
    MovimientoInput,
    Firma,
    FiltrosMovimiento,
    ResultadoMovimientos
} from '../models/movimiento.model';


@Injectable({
    providedIn: 'root'
})
export class MovimientosService {

    private readonly c = inject(SupabaseService).client;


    // ==========================================
    // LISTAR MOVIMIENTOS
    // ==========================================

    async listar() {

        const rows: Movimiento[] = [];

        for (let offset = 0; ; offset += 100) {

            const { data, error } = await this.c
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
                    creado_at,
                    recibido_at,
                    recibido_por,
                    vence_at,
incluye_igv,
moneda,
estado_pago,
fecha_pago,
pagado_por
                `)
                .order('numero', { ascending: false })
                .range(offset, offset + 99);

            if (error) throw error;

            rows.push(...(data as Movimiento[]));

            if (data.length < 100) return rows;

        }

    }


    // ==========================================
    // LISTAR MOVIMIENTOS CON FILTROS
    // ==========================================

    async listarFiltrado(

        filtros: FiltrosMovimiento,

        pagina: number = 0,

        limite: number = 10

    ): Promise<ResultadoMovimientos> {

        if (
            !Number.isInteger(pagina) ||
            pagina < 0 ||
            ![10, 15, 25, 50, 100].includes(limite)
        ) {

            throw new Error('Paginación inválida.');

        }


        // VALIDAR FECHAS

        const fechaValida = (valor: string): boolean => {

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
            (filtros.desde && !fechaValida(filtros.desde)) ||
            (filtros.hasta && !fechaValida(filtros.hasta))
        ) {

            throw new Error('Selecciona fechas válidas.');

        }


        if (
            filtros.desde &&
            filtros.hasta &&
            filtros.desde > filtros.hasta
        ) {

            throw new Error(
                'La fecha inicial no puede ser mayor a la fecha final.'
            );

        }


        // CONSULTA PRINCIPAL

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
                creado_at,
                recibido_at,
                recibido_por,
                vence_at,
incluye_igv,
moneda,
estado_pago,
fecha_pago,
pagado_por
            `, {
                count: 'exact'
            });


        // FILTRO POR EMISOR

        if (filtros.emisor) {

            query = query.eq(
                'emisor',
                filtros.emisor
            );

        }


        // FILTRO POR RECEPTOR

        if (filtros.receptor) {

            query = query.eq(
                'receptor',
                filtros.receptor
            );

        }


        // FILTRO POR TIPO

        if (filtros.tipo) {

            query = query.eq(
                'tipo',
                filtros.tipo
            );

        }


        // FILTRO POR ESTADO

        if (filtros.estado === 'RECIBIDO') {

            query = query.not(
                'recibido_at',
                'is',
                null
            );

        }


        if (filtros.estado === 'PENDIENTE') {

            query = query.is(
                'recibido_at',
                null
            );

        }

// ==========================================
// FILTRO POR ESTADO DE PAGO
// ==========================================

if (filtros.estadoPago) {

    query = query.eq(

        'estado_pago',

        filtros.estadoPago

    );

}
        // FECHA INICIAL - HORARIO PERU

        if (filtros.desde) {

            query = query.gte(

                'creado_at',

                `${filtros.desde}T00:00:00-05:00`

            );

        }


        // FECHA FINAL - HORARIO PERU

        if (filtros.hasta) {

            const siguiente = new Date(
                `${filtros.hasta}T00:00:00Z`
            );

            siguiente.setUTCDate(
                siguiente.getUTCDate() + 1
            );

            const fechaHasta = siguiente
                .toISOString()
                .slice(0, 10);

            query = query.lt(

                'creado_at',

                `${fechaHasta}T00:00:00-05:00`

            );

        }


        // ORDENAMIENTO

        if (filtros.estado === 'RECIBIDO') {

            query = query.order('recibido_at', {

                ascending: false,

                nullsFirst: false

            });

        } else {

            query = query.order('creado_at', {

                ascending: false

            });

        }


        query = query

            .order('numero', {
                ascending: false
            })

            .order('id', {
                ascending: false
            });


        // BUSQUEDA POR EMPRESA, EQUIPO O SERIE

        const buscar = filtros.buscar
            .trim()
            .toUpperCase();


        if (buscar) {

            const registros: Movimiento[] = [];

            let offset = 0;

            while (true) {

                const { data, error } = await query
                    .range(offset, offset + 99);

                if (error) throw error;

                const filas = (data || []) as Movimiento[];

                registros.push(...filas);

                if (filas.length < 100) break;

                offset += filas.length;

            }


            const encontrados = registros.filter(m => {

                const contenido = [

                    String(m.numero),

                    m.emisor,

                    m.receptor,

                    m.responsable,

                    ...(m.items || []).flatMap(i => [

                        i.nombre,

                        ...(i.series || [])

                    ])

                ].join(' ').toUpperCase();

                return contenido.includes(buscar);

            });


            const inicio = pagina * limite;

            return {

                registros: encontrados.slice(
                    inicio,
                    inicio + limite
                ),

                total: encontrados.length

            };

        }


        // PAGINACION DESDE SUPABASE

        const inicio = pagina * limite;

        const fin = inicio + limite - 1;

        const { data, error, count } = await query
            .range(inicio, fin);

        if (error) throw error;


        return {

            registros: (data || []) as Movimiento[],

            total: count || 0

        };

    }


    // ==========================================
    // DETALLE DEL MOVIMIENTO
    // ==========================================

    async detalle(id: string) {

        const { data, error } = await this.c
            .from('movimientos')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        return data as Movimiento;

    }


    // ==========================================
    // CREAR MOVIMIENTO
    // ==========================================

    async crear(m: MovimientoInput) {

        const { data, error } = await this.c
            .rpc('crear_movimiento', {
                p: m
            });

        if (error) throw error;

        return data as string;

    }


    // ==========================================
    // CONSULTAR RECEPCION
    // ==========================================

    async recepcion(token: string) {

        const { data, error } = await this.c
            .rpc('consultar_recepcion', {
                t: token
            });

        if (error) throw error;

        if (!data) {

            throw new Error(
                'Enlace inválido o vencido.'
            );

        }

        return data as Movimiento;

    }


    // ==========================================
    // CONFIRMAR RECEPCION
    // ==========================================

    async confirmar(
        token: string,
        nombre: string,
        firma: Firma,
        observacion: string
    ) {

        const { data, error } = await this.c
            .rpc('confirmar_recepcion', {
                t: token,
                nombre,
                firma,
                observacion
            });

        if (error) throw error;

        return data as Movimiento;

    }


    // ==========================================
    // GENERAR ENLACE DE RECEPCION
    // ==========================================

    enlace(token: string) {

        return `${location.origin}/recepcion/${token}`;

    }
    // ==========================================
// CONFIRMAR PAGO DE MOVIMIENTOS
// ==========================================

async confirmarPago(ids: string[]): Promise<number> {

    if (

        !Array.isArray(ids) ||

        ids.length < 1 ||

        ids.length > 100

    ) {

        throw new Error(
            'Selecciona entre 1 y 100 movimientos.'
        );

    }

    if (new Set(ids).size !== ids.length) {

        throw new Error(
            'Existen movimientos duplicados.'
        );

    }

    const { data, error } = await this.c

        .rpc('confirmar_pago_movimientos', {

            p_ids: ids

        });

    if (error) throw error;

    const cantidad = Number(data);

    if (cantidad !== ids.length) {

        throw new Error(
            'No se pudo confirmar el resultado del pago.'
        );

    }

    return cantidad;

}

}
