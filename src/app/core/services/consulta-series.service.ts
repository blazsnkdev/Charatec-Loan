import { Injectable, inject } from '@angular/core';

import { SupabaseService } from './supabase.service';


export interface ResultadoSerie {

    registro_id: string;
    modulo: string;
    numero_registro: string;
    empresa: string | null;
    canal: string;
    articulo: string;
    serie: string;
    cliente: string | null;
    fecha_operacion: string | null;
    fecha_entrega_real: string | null;
    estado: string;

}


@Injectable({
    providedIn: 'root'
})
export class ConsultaSeriesService {

    private readonly db =
        inject(SupabaseService).client;


    async buscar(serie: string): Promise<ResultadoSerie[]> {

        const { data, error } = await this.db.rpc(
            'buscar_numero_serie',
            {
                p_serie: serie.trim()
            }
        );

        if (error) {
            throw new Error(error.message);
        }

        return (data ?? []) as ResultadoSerie[];

    }

}