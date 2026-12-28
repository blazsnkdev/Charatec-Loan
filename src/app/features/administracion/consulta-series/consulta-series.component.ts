import {
    Component,
    inject,
    signal
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import {
    ConsultaSeriesService,
    ResultadoSerie
} from '../../../core/services/consulta-series.service';


@Component({

    selector: 'app-consulta-series',

    standalone: true,

    imports: [
        FormsModule,
        RouterLink,
        MatIconModule
    ],

    templateUrl: './consulta-series.component.html',

    styleUrl: './consulta-series.component.css'

})
export class ConsultaSeriesComponent {

    private readonly servicio =
        inject(ConsultaSeriesService);


    // ==========================================
    // ESTADOS
    // ==========================================

    serie = '';

    resultados = signal<ResultadoSerie[]>([]);

    buscando = signal(false);

    consultado = signal(false);

    error = signal('');


    // ==========================================
    // BUSCAR NUMERO DE SERIE
    // ==========================================

    async buscar(): Promise<void> {

        if (this.buscando()) return;

        const valor = this.serie.trim();

        this.error.set('');


        if (valor.length < 3) {

            this.error.set(
                'Ingresa como mínimo 3 caracteres.'
            );

            return;

        }


        this.buscando.set(true);

        this.consultado.set(false);

        this.resultados.set([]);


        try {

            const data = await this.servicio.buscar(valor);

            this.resultados.set(data);

            this.consultado.set(true);

        } catch (e) {

            this.error.set(

                e instanceof Error
                    ? e.message
                    : 'No se pudo realizar la consulta.'

            );

        } finally {

            this.buscando.set(false);

        }

    }


    // ==========================================
    // LIMPIAR BUSQUEDA
    // ==========================================

    limpiar(): void {

        if (this.buscando()) return;

        this.serie = '';

        this.resultados.set([]);

        this.consultado.set(false);

        this.error.set('');

    }


    // ==========================================
    // FORMATEAR FECHAS
    // ==========================================

    fecha(valor: string | null): string {

        if (!valor) return '—';

        const partes = valor.slice(0, 10).split('-');

        return `${partes[2]}/${partes[1]}/${partes[0]}`;

    }


    // ==========================================
    // ESTADO DEL REGISTRO
    // ==========================================

    esEntregado(estado: string): boolean {

        return [
            'ENTREGADO',
            'RECIBIDO',
            'FACTURADO'
        ].includes(estado);

    }


    // ==========================================
    // RUTA DEL REGISTRO ORIGINAL
    // ==========================================

    rutaRegistro(r: ResultadoSerie): string {

        if (r.modulo === 'VENTAS') {

            return `/ventas/${r.registro_id}`;

        }

        if (r.modulo === 'MOVIMIENTOS') {

            return `/movimientos/${r.registro_id}`;

        }

        const canal = (r.canal ?? '').toUpperCase();

        if (canal.includes('RIPLEY')) {

            return '/marketplace/ripley';

        }

        if (canal.includes('LIBRE')) {

            return '/marketplace/mercadolibre';

        }

        return '/marketplace/seller';

    }

}