import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';


@Injectable({
    providedIn: 'root'
})
export class HistorialProductosService {

    private readonly c = inject(SupabaseService).client;


    // ==========================================
    // BUSCAR HISTORIAL DE PRODUCTOS
    // ==========================================

    async buscar(busqueda: string): Promise<string[]> {

        const texto = busqueda.trim();

        if (texto.length < 2) return [];

        const { data, error } = await this.c
            .rpc('buscar_historial_productos', {

                p_busqueda: texto

            });

        if (error) throw error;

        return (data || []).map(
            (item: { nombre: string }) => item.nombre
        );

    }

}