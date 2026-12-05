import { inject, Injectable, signal } from '@angular/core';

import { SupabaseService } from './supabase.service';

export type RolUsuario =
    'operador' |
    'marketing' |
    null;

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private readonly client =
        inject(SupabaseService).client;

    readonly rol = signal<RolUsuario>(null);


    // ==========================================
    // INICIAR SESION
    // ==========================================

    async login(
        email: string,
        password: string
    ): Promise<void> {

        const { error } =
            await this.client.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        if (!await this.autorizado()) {

            await this.salir();

            throw new Error(
                'Cuenta no autorizada para Charatec.'
            );

        }

    }


    // ==========================================
    // IDENTIFICAR ROL DEL USUARIO
    // ==========================================

    async obtenerRol(): Promise<RolUsuario> {

        const { data, error } =
            await this.client.auth.getUser();

        if (error || !data.user) {

            this.rol.set(null);

            return null;

        }

        const usuario = data.user;


        // USUARIO EXCLUSIVO DE MARKETING

        if (usuario.app_metadata?.['rol'] === 'marketing') {

            this.rol.set('marketing');

            return 'marketing';

        }


        // OPERADORES ACTUALES

        const resultado =
            await this.client.rpc('es_operador');

        if (
            !resultado.error &&
            resultado.data === true
        ) {

            this.rol.set('operador');

            return 'operador';

        }


        this.rol.set(null);

        return null;

    }


    // ==========================================
    // VERIFICAR AUTORIZACION
    // ==========================================

    async autorizado(): Promise<boolean> {

        const rol = await this.obtenerRol();

        return rol !== null;

    }


    // ==========================================
    // VERIFICAR MARKETING
    // ==========================================

    esMarketing(): boolean {

        return this.rol() === 'marketing';

    }


    // ==========================================
    // VERIFICAR OPERADOR
    // ==========================================

    esOperador(): boolean {

        return this.rol() === 'operador';

    }


    // ==========================================
    // CERRAR SESION
    // ==========================================

    async salir(): Promise<void> {

        await this.client.auth.signOut();

        this.rol.set(null);

    }

}