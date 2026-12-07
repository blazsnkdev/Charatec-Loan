import {
    Component,
    inject,
    signal,
    effect,
    DestroyRef
} from '@angular/core';

import {
    LoadingService
} from '../../../core/services/loading.service';

@Component({

    selector: 'app-loading-overlay',

    standalone: true,

    templateUrl: './loading-overlay.component.html',

    styleUrl: './loading-overlay.component.css'

})
export class LoadingOverlayComponent {

    readonly loading = inject(LoadingService);

    private readonly destroyRef = inject(DestroyRef);

    readonly visible = signal(false);

    readonly progreso = signal(0);

    private frame = 0;

    private cierre?: ReturnType<typeof setTimeout>;

    private inicio = 0;

    constructor() {

        effect(() => {

            if (this.loading.cargando()) {

                this.iniciar();

            } else {

                this.finalizar();

            }

        });

        this.destroyRef.onDestroy(() => {

            cancelAnimationFrame(this.frame);

            clearTimeout(this.cierre);

        });

    }

    private iniciar(): void {

        clearTimeout(this.cierre);

        cancelAnimationFrame(this.frame);

        this.progreso.set(0);

        this.visible.set(true);

        this.inicio = performance.now();

        const animar = (ahora: number) => {

            const transcurrido = ahora - this.inicio;

            const avance = Math.min(
                90,
                100 * (1 - Math.exp(-transcurrido / 350))
            );

            this.progreso.set(avance);

            if (avance < 90) {

                this.frame = requestAnimationFrame(animar);

            }

        };

        this.frame = requestAnimationFrame(animar);

    }

    private finalizar(): void {

        cancelAnimationFrame(this.frame);

        clearTimeout(this.cierre);

        if (!this.visible()) return;

        this.progreso.set(100);

        this.cierre = setTimeout(() => {

            this.visible.set(false);

        }, 120);

    }

}