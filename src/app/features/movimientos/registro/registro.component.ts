
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import {
    ProductoAutocompleteComponent
} from '../../../shared/component/producto-autocomplete/producto-autocomplete.component';
import { SignatureComponent } from '../../../shared/component/signature/signature.component';

import {
    EMISORES,
    RECEPTORES,
    TIPOS,
    Item,
    MovimientoInput,
    total
} from '../../../core/models/movimiento.model';

import { MovimientosService } from '../../../core/services/movimientos.service';


@Component({

    imports: [
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatCheckboxModule,
        SignatureComponent,
        ProductoAutocompleteComponent
    ],

    templateUrl: './registro.component.html',

    styleUrl: './registro.component.css'

})


export class RegistroComponent {

    // ==========================================
    // CONFIGURACION GENERAL
    // ==========================================

    emisor = EMISORES;
    receptor = RECEPTORES;
    tipos = TIPOS;

    monedas = [
        { valor: 'USD', nombre: 'DÓLARES (USD)' },
        { valor: 'PEN', nombre: 'SOLES (PEN)' }
    ];

    monedaSeleccionada: 'USD' | 'PEN' = 'USD';

    incluyeIgv = true;

    private readonly s = inject(MovimientosService);

    private readonly r = inject(Router);

    busy = false;

    error = '';

    total = total;


    // ==========================================
    // FORMULARIO
    // ==========================================

    form: MovimientoInput = {

        tipo: 'PRESTAMO',
        emisor: '',
        receptor: '',
        responsable: '',
        observaciones: '',
        items: [this.nuevo()],
        firma_entrega: [],

        moneda: 'USD',
        incluye_igv: true

    };


    // ==========================================
    // FORMATO DE MONEDA
    // ==========================================

    moneda(n: number): string {

        const simbolo =
            this.monedaSeleccionada === 'USD'
                ? 'US$'
                : 'S/';

        const importe = new Intl.NumberFormat('en-US', {

            minimumFractionDigits: 2,

            maximumFractionDigits: 2

        }).format(n);

        return `${simbolo} ${importe}`;

    }


    // ==========================================
    // NUEVO EQUIPO
    // ==========================================

    nuevo(): Item {

        return {

            nombre: '',

            cantidad: 1,

            series: [''],

            precio: 0

        };

    }


    // ==========================================
    // AGREGAR EQUIPO
    // ==========================================

    agregar(): void {

        if (this.form.items.length < 50) {

            this.form.items.push(this.nuevo());

        }

    }


    // ==========================================
    // ELIMINAR EQUIPO
    // ==========================================

    eliminar(index: number): void {

        if (this.form.items.length > 1) {

            this.form.items.splice(index, 1);

        }

    }


    // ==========================================
    // ACTUALIZAR CANTIDAD Y SERIES
    // ==========================================

    cantidad(i: Item, v: number): void {

        i.cantidad = Math.min(
            100,
            Math.max(1, Math.floor(Number(v) || 1))
        );

        i.series = Array.from(
            { length: i.cantidad },
            (_, n) => i.series[n] || ''
        );

    }


    // ==========================================
    // CALCULAR IMPORTE DEL EQUIPO
    // ==========================================

    importe(i: Item): number {

        return Math.round(
            (Number(i.precio) || 0) * 100
        ) * i.cantidad / 100;

    }


    // ==========================================
    // GUARDAR MOVIMIENTO
    // ==========================================

    async guardar(): Promise<void> {

        if (this.busy) return;

        this.error = '';

        const f = this.form;

        const series = f.items.flatMap(
            i => i.series.map(
                s => s.trim().toUpperCase()
            )
        );


        // VALIDACIONES

        if (

            !f.emisor ||

            !f.receptor ||

            f.responsable.trim().length < 2 ||

            !f.firma_entrega.length ||

            !f.items.length ||

            f.items.some(i =>

                i.nombre.trim().length < 2 ||

                !Number.isFinite(i.precio) ||

                i.precio < 0 ||

                i.precio > 1000000 ||

                i.series.length !== i.cantidad

            ) ||

            series.some(s => !s) ||

            new Set(series).size !== series.length

        ) {

            this.error =
                'Completa los datos, una serie distinta por unidad y la firma.';

            return;

        }


        // REGISTRAR MOVIMIENTO

        this.busy = true;

        try {

            const movimiento: MovimientoInput = {

                ...f,

                moneda: this.monedaSeleccionada,

                incluye_igv: this.incluyeIgv,

                items: f.items.map(i => ({

                    ...i,

                    nombre: i.nombre.trim(),

                    precio:
                        Math.round(i.precio * 100) / 100,

                    series: i.series.map(
                        s => s.trim().toUpperCase()
                    )

                }))

            };

            const id = await this.s.crear(movimiento);

            await this.r.navigate([
                '/movimientos',
                id
            ]);

        } catch (e) {

            this.error = (e as Error).message;

        } finally {

            this.busy = false;

        }

    }

}
