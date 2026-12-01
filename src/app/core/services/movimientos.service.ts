
import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
    Movimiento,
    MovimientoInput,
    Firma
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
                    moneda
                `)
                .order('numero', { ascending: false })
                .range(offset, offset + 99);

            if (error) throw error;

            rows.push(...(data as Movimiento[]));

            if (data.length < 100) return rows;

        }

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
            throw new Error('Enlace inválido o vencido.');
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

}
