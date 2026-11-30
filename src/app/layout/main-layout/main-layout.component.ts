
import { Component, inject } from '@angular/core';

import {
    Router,
    RouterLink,
    RouterOutlet,
    RouterLinkActive
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';

import { AuthService } from '../../core/services/auth.service';


@Component({
    imports: [
        RouterLink,
        RouterOutlet,
        RouterLinkActive,
        MatButtonModule
    ],

    template: `

        <header class="nav">

            <div class="nav-inner">

                <!-- LOGO CORPORATIVO -->

                <div class="logo-slot">

                    <img
                        src="/edabaf8d-dc8a-43fd-b6c9-b178ae3ffcd5.png"
                        alt="Corporación Charatec"
                        class="brand-logo"
                    />

                </div>


                <!-- MENU DE NAVEGACION -->

                <div class="nav-links">

                    <a
                        routerLink="/movimientos"
                        routerLinkActive="active"
                        [routerLinkActiveOptions]="{ exact: true }">

                        Movimientos

                    </a>

                    <a
                        routerLink="/movimientos/nuevo"
                        routerLinkActive="active">

                        Nuevo registro

                    </a>

                    <button mat-button (click)="salir()">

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

    private readonly a = inject(AuthService);

    private readonly r = inject(Router);


    async salir() {

        await this.a.salir();

        await this.r.navigateByUrl('/login');

    }

}
