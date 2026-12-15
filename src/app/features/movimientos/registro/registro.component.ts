
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';

import { A11yModule } from '@angular/cdk/a11y';

import {
    ProductoAutocompleteComponent
} from '../../../shared/component/producto-autocomplete/producto-autocomplete.component';

import {
    SignatureComponent
} from '../../../shared/component/signature/signature.component';

import {
    EMISORES,
    RECEPTORES,
    TIPOS,
    Item,
    MovimientoInput,
    total
} from '../../../core/models/movimiento.model';

import {
    MovimientosService
} from '../../../core/services/movimientos.service';


// ==========================================
// MODELO DE VALIDACION
// ==========================================

interface GrupoValidacion {

    titulo: string;
    errores: string[];

}


@Component({

    imports: [
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatCheckboxModule,
        MatIconModule,
        A11yModule,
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
    // POPUP DE VALIDACION
    // ==========================================

    mostrarErrores = false;

    erroresValidacion: GrupoValidacion[] = [];


    get totalErrores(): number {

        return this.erroresValidacion.reduce(

            (total, grupo) =>
                total + grupo.errores.length,

            0

        );

    }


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

            Math.max(
                1,
                Math.floor(Number(v) || 1)
            )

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
    // VALIDACION DEL FORMULARIO
    // ==========================================

    obtenerErrores(): GrupoValidacion[] {

        const f = this.form;

        const generales: string[] = [];

        const equipos: string[] = [];

        const conformidad: string[] = [];


        // ======================================
        // 01 / DATOS GENERALES
        // ======================================

        if (!f.tipo) {

            generales.push(
                'Selecciona el tipo de movimiento.'
            );

        }

        if (!f.emisor) {

            generales.push(
                'Selecciona la empresa emisora.'
            );

        }

        if (!f.receptor) {

            generales.push(
                'Selecciona la empresa receptora.'
            );

        }

        if ((f.responsable || '').trim().length < 2) {

            generales.push(
                'Ingresa el responsable de entrega.'
            );

        }


        // ======================================
        // 02 / EQUIPOS
        // ======================================

        if (!f.items.length) {

            equipos.push(
                'Agrega por lo menos un equipo.'
            );

        }

        const seriesRegistradas =
            new Map<string, string>();


        f.items.forEach((i, n) => {

            const equipo = `Equipo ${n + 1}`;


            // NOMBRE

            if ((i.nombre || '').trim().length < 2) {

                equipos.push(
                    `${equipo}: ingresa el nombre del equipo.`
                );

            }


            // CANTIDAD

            if (

                !Number.isInteger(i.cantidad) ||

                i.cantidad < 1 ||

                i.cantidad > 100

            ) {

                equipos.push(
                    `${equipo}: ingresa una cantidad válida.`
                );

            }


            // PRECIO

            if (

                !Number.isFinite(i.precio) ||

                i.precio < 0 ||

                i.precio > 1000000

            ) {

                equipos.push(
                    `${equipo}: ingresa un precio válido.`
                );

            }


            // NUMERO DE SERIES

            if (i.series.length !== i.cantidad) {

                equipos.push(
                    `${equipo}: la cantidad de series no coincide con las unidades.`
                );

            }


            // VALIDAR SERIES

            i.series.forEach((s, j) => {

                const serie = (s || '')
                    .trim()
                    .toUpperCase();

                const ubicacion =
                    `${equipo}, serie ${j + 1}`;


                // SERIE VACIA

                if (!serie) {

                    equipos.push(
                        `${equipo}: completa la serie ${j + 1}.`
                    );

                    return;

                }


                // SERIE DUPLICADA

                const anterior =
                    seriesRegistradas.get(serie);

                if (anterior) {

                    equipos.push(

                        `${ubicacion}: serie duplicada "${serie}" con ${anterior}.`

                    );

                } else {

                    seriesRegistradas.set(
                        serie,
                        ubicacion
                    );

                }

            });

        });


        // ======================================
        // 03 / CONFORMIDAD DE ENTREGA
        // ======================================

        if (!f.firma_entrega?.length) {

            conformidad.push(
                'Realiza la firma del responsable de entrega.'
            );

        }


        // ======================================
        // RETORNAR GRUPOS CON ERRORES
        // ======================================

        return [

            {
                titulo: '01 / Datos generales',
                errores: generales
            },

            {
                titulo: '02 / Equipos',
                errores: equipos
            },

            {
                titulo: '03 / Conformidad de entrega',
                errores: conformidad
            }

        ].filter(

            grupo => grupo.errores.length > 0

        );

    }


    // ==========================================
    // CERRAR POPUP
    // ==========================================

    cerrarErrores(): void {

        this.mostrarErrores = false;

        this.erroresValidacion = [];

    }


    // ==========================================
    // GUARDAR MOVIMIENTO
    // ==========================================

    async guardar(): Promise<void> {

        if (this.busy) return;

        this.error = '';

        const f = this.form;


        // ======================================
        // VALIDAR DATOS
        // ======================================

        this.erroresValidacion =
            this.obtenerErrores();

        if (this.erroresValidacion.length > 0) {

            this.mostrarErrores = true;

            return;

        }

        this.mostrarErrores = false;


        // ======================================
        // REGISTRAR MOVIMIENTO
        // ======================================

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

            const id =
                await this.s.crear(movimiento);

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
