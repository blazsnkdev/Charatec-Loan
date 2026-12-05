import { inject } from '@angular/core';

import {
    CanActivateFn,
    Router
} from '@angular/router';

import {
    AuthService
} from '../services/auth.service';

export const authGuard: CanActivateFn =
    async (route, state) => {

        const auth = inject(AuthService);

        const router = inject(Router);


        // VERIFICAR AUTENTICACION

        const rol = await auth.obtenerRol();

        if (!rol) {

            return router.createUrlTree([
                '/login'
            ]);

        }


        // OPERADOR CON ACCESO COMPLETO

        if (rol === 'operador') {

            return true;

        }


        // RESTRINGIR USUARIO MARKETING

        if (rol === 'marketing') {

            const url = state.url
                .split('?')[0]
                .split('#')[0];


            if (
                url === '/marketing' ||
                url.startsWith('/marketing/')
            ) {

                return true;

            }


            return router.createUrlTree([
                '/marketing/sorteos'
            ]);

        }


        return router.createUrlTree([
            '/login'
        ]);

    };