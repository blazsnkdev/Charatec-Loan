import { Injectable, signal, computed } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class LoadingService {

    private readonly pendientes = signal(0);

    readonly cargando = computed(
        () => this.pendientes() > 0
    );

    iniciar(): () => void {

        this.pendientes.update(valor => valor + 1);

        let finalizado = false;

        return () => {

            if (finalizado) return;

            finalizado = true;

            this.pendientes.update(
                valor => Math.max(0, valor - 1)
            );

        };

    }

    async ejecutar<T>(
        operacion: () => Promise<T>
    ): Promise<T> {

        const finalizar = this.iniciar();

        try {

            return await operacion();

        } finally {

            finalizar();

        }

    }

}