import { Component, inject, signal, DestroyRef } from '@angular/core';
import {
    LoadingOverlayComponent
} from '../../shared/component/loading-overlay/loading-overlay.component';
import {
    Router,
    RouterLink,
    RouterOutlet,
    NavigationStart,
    NavigationEnd,
    NavigationCancel,
    NavigationError,
    NavigationSkipped
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';

import { AuthService } from '../../core/services/auth.service';
import {
    takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
    LoadingService
} from '../../core/services/loading.service';
@Component({

    imports: [
        RouterLink,
        RouterOutlet,
        MatButtonModule,
        MatMenuModule,
        LoadingOverlayComponent
    ],

    templateUrl: './main-layout.component.html'

})
export class MainLayoutComponent {

    private readonly a = inject(AuthService);

    private readonly r = inject(Router);
    private readonly loading = inject(LoadingService);

    private readonly destroyRef = inject(DestroyRef);

    private readonly navegaciones =
        new Map<number, () => void>();

    readonly mostrarAccesoRestringido = signal(false);

    readonly moduloRestringido = signal('');
    // ==========================================
    // LOADING GLOBAL - CAMBIO DE INTERFACES
    // ==========================================

    constructor() {

        this.r.events

            .pipe(takeUntilDestroyed(this.destroyRef))

            .subscribe(evento => {

                if (evento instanceof NavigationStart) {

                    this.navegaciones.set(
                        evento.id,
                        this.loading.iniciar()
                    );

                }

                if (
                    evento instanceof NavigationEnd ||
                    evento instanceof NavigationCancel ||
                    evento instanceof NavigationError ||
                    evento instanceof NavigationSkipped
                ) {

                    this.navegaciones.get(evento.id)?.();

                    this.navegaciones.delete(evento.id);

                }

            });

        this.destroyRef.onDestroy(() => {

            this.navegaciones.forEach(
                finalizar => finalizar()
            );

            this.navegaciones.clear();

        });

    }
    get esMarketing(): boolean {

        return this.a.esMarketing();

    }

    abrirAccesoRestringido(modulo: string): void {

        this.moduloRestringido.set(modulo);

        this.mostrarAccesoRestringido.set(true);

    }

    cerrarAccesoRestringido(): void {

        this.mostrarAccesoRestringido.set(false);

        this.moduloRestringido.set('');

    }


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
    // MODULO DE MARKETING ACTIVO
    // ==========================================

    get marketingActivo(): boolean {

        return this.r.isActive('/marketing', {

            paths: 'subset',
            queryParams: 'ignored',
            fragment: 'ignored',
            matrixParams: 'ignored'

        });

    }
    // ==========================================
    // MODULO DE CALENDARIO ACTIVO
    // ==========================================

    get calendarioActivo(): boolean {

        return this.r.isActive('/calendario', {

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