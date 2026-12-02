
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

    template: `

        <header class="nav">

            <div class="nav-inner">


                <!-- LOGO CORPORATIVO -->

                <div class="logo-slot">

                    <img
                        src="/logo_web_charatec.png"
                        alt="Corporación Charatec"
                        class="brand-logo"
                    />

                </div>


                <!-- MENU DE NAVEGACION -->

                <div class="nav-links">


                    <!-- MENU DE MOVIMIENTOS -->

                    <button
                        mat-button
                        class="nav-ventas"
                        [class.nav-ventas-active]="movimientosActivo"
                        [matMenuTriggerFor]="menuMovimientos">

                        Movimientos

                        <span class="nav-arrow">▾</span>

                    </button>


                    <mat-menu #menuMovimientos="matMenu">

                        <button
                            mat-menu-item
                            routerLink="/movimientos">

                            Historial de movimientos

                        </button>

                        <button
                            mat-menu-item
                            routerLink="/movimientos/nuevo">

                            Nuevo registro

                        </button>

                    </mat-menu>


                    <!-- MENU DE VENTAS -->

                    <button
                        mat-button
                        class="nav-ventas"
                        [class.nav-ventas-active]="ventasActivo"
                        [matMenuTriggerFor]="menuVentas">

                        Ventas

                        <span class="nav-arrow">▾</span>

                    </button>


                    <mat-menu #menuVentas="matMenu">

                        <button
                            mat-menu-item
                            routerLink="/ventas">

                            Historial de ventas

                        </button>

                        <button
                            mat-menu-item
                            routerLink="/ventas/nuevo">

                            Nueva venta / separación

                        </button>

                        <button
                            mat-menu-item
                            routerLink="/ventas"
                            [queryParams]="{ estado: 'PENDIENTE' }">

                            Entregas pendientes

                        </button>

                    </mat-menu>
<!-- MENU DE MARKETPLACE -->

<button
    mat-button
    class="nav-ventas"
    [class.nav-ventas-active]="marketplaceActivo"
    [matMenuTriggerFor]="menuMarketplace">

    Marketplace

    <span class="nav-arrow">▾</span>

</button>

<mat-menu #menuMarketplace="matMenu">
    <button mat-menu-item routerLink="/marketplace/seller">
        Seller Center
    </button>
</mat-menu>

                    <!-- MENU DE ADMINISTRACION -->

                    <button
                        mat-button
                        class="nav-ventas"
                        [class.nav-ventas-active]="administracionActiva"
                        [matMenuTriggerFor]="menuAdministracion">

                        Administración

                        <span class="nav-arrow">▾</span>

                    </button>


                    <mat-menu #menuAdministracion="matMenu">

                        <button
                            mat-menu-item
                            routerLink="/administracion/graficos">

                            Gráficos y estadísticas

                        </button>

                        <button
                            mat-menu-item
                            routerLink="/administracion/reportes">

                            Generar reportes

                        </button>

                        <button
                            mat-menu-item
                            routerLink="/administracion/exportar">

                            Exportación general

                        </button>

                    </mat-menu>


                    <!-- CERRAR SESION -->

                    <button
                        mat-button
                        (click)="salir()">

                        Cerrar sesión

                    </button>


                </div>

            </div>

        </header>


        <!-- CONTENIDO PRINCIPAL -->

        <main class="workspace">

            <router-outlet/>

        </main>

    `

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
