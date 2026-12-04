
import { Component, inject } from '@angular/core';

import {
    Router,
    RouterLink,
    RouterOutlet
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';

import { AuthService } from '../../core/services/auth.service';


@Component({

    imports: [
        RouterLink,
        RouterOutlet,
        MatButtonModule,
        MatMenuModule
    ],

    templateUrl: './main-layout.component.html'

})
export class MainLayoutComponent {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly a = inject(AuthService);

    private readonly r = inject(Router);


    // ==========================================
    // MODULO DE MOVIMIENTOS ACTIVO
    // ==========================================

    get movimientosActivo(): boolean {

        return this.r.isActive('/movimientos', {

            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored'

        });

    }


    // ==========================================
    // MODULO DE VENTAS ACTIVO
    // ==========================================

    get ventasActivo(): boolean {

        return this.r.isActive('/ventas', {

            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored'

        });

    }


    // ==========================================
    // MODULO DE MARKETPLACE ACTIVO
    // ==========================================

    get marketplaceActivo(): boolean {

        return this.r.isActive('/marketplace', {

            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored'

        });

    }


    // ==========================================
    // MODULO DE ADMINISTRACION ACTIVO
    // ==========================================

    get administracionActiva(): boolean {

        return this.r.isActive('/administracion', {

            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored'

        });

    }


    // ==========================================
    // CERRAR SESION
    // ==========================================

    async salir(): Promise<void> {

        await this.a.salir();

        await this.r.navigateByUrl('/login');

    }

}
