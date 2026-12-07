import { Injectable, inject } from '@angular/core';

import { createClient } from '@supabase/supabase-js';

import { supabaseConfig } from '../config/supabase.config';

import { LoadingService } from './loading.service';

@Injectable({
    providedIn: 'root'
})
export class SupabaseService {

    private readonly loading = inject(LoadingService);

    readonly client = createClient(

        supabaseConfig.url,

        supabaseConfig.key,

        {

            global: {

                fetch: async (input, init) => {

                    const finalizar = this.loading.iniciar();

                    try {

                        const response = await fetch(input, init);

                        await response.clone().arrayBuffer();

                        return response;

                    } finally {

                        finalizar();

                    }

                }

            }

        }

    );

}