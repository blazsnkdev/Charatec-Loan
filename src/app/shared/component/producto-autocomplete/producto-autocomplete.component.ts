import {
    Component,
    inject,
    Input,
    forwardRef,
    signal
} from '@angular/core';

import {
    ControlValueAccessor,
    NG_VALUE_ACCESSOR
} from '@angular/forms';

import {
    MatAutocompleteModule
} from '@angular/material/autocomplete';

import {
    MatFormFieldModule
} from '@angular/material/form-field';

import {
    MatInputModule
} from '@angular/material/input';

import {
    Subject,
    of,
    timer,
    switchMap,
    catchError
} from 'rxjs';

import {
    takeUntilDestroyed
} from '@angular/core/rxjs-interop';

import {
    HistorialProductosService
} from '../../../core/services/historial-productos.service';


@Component({

    selector: 'app-producto-autocomplete',

    standalone: true,

    imports: [
        MatAutocompleteModule,
        MatFormFieldModule,
        MatInputModule
    ],

    templateUrl: './producto-autocomplete.component.html',

    styleUrl: './producto-autocomplete.component.css',

    providers: [

        {
            provide: NG_VALUE_ACCESSOR,

            useExisting: forwardRef(
                () => ProductoAutocompleteComponent
            ),

            multi: true
        }

    ]

})
export class ProductoAutocompleteComponent
    implements ControlValueAccessor {


    // ==========================================
    // CONFIGURACION
    // ==========================================

    @Input() etiqueta = 'Nombre del producto';

    @Input() requerido = true;

    @Input() maxLength = 200;


    private readonly servicio =
        inject(HistorialProductosService);


    valor = signal('');

    deshabilitado = signal(false);

    resultados = signal<string[]>([]);


    private readonly busqueda$ =
        new Subject<string>();


    private onChange: (valor: string) => void =
        () => {};

    private onTouched: () => void =
        () => {};


    // ==========================================
    // BUSQUEDA AUTOMATICA
    // ==========================================

    constructor() {

        this.busqueda$
            .pipe(

                switchMap(texto => {

                    const buscar = texto.trim();

                    if (buscar.length < 2) {

                        return of<string[]>([]);

                    }

                    return timer(1250).pipe(

                        switchMap(() =>
                            this.servicio.buscar(buscar)
                        ),

                        catchError(error => {

                            console.warn(
                                'Error consultando historial:',
                                error
                            );

                            return of<string[]>([]);

                        })

                    );

                }),

                takeUntilDestroyed()

            )
            .subscribe(resultados => {

                this.resultados.set(resultados);

            });

    }


    // ==========================================
    // ESCRITURA MANUAL
    // ==========================================

    escribir(texto: string): void {

        this.valor.set(texto);

        this.onChange(texto);

        this.resultados.set([]);

        this.busqueda$.next(texto);

    }


    // ==========================================
    // SELECCIONAR PRODUCTO
    // ==========================================

    seleccionar(nombre: string): void {

        this.valor.set(nombre);

        this.onChange(nombre);

        this.busqueda$.next('');

        this.resultados.set([]);

    }


    // ==========================================
    // INTEGRACION CON NGMODEL
    // ==========================================

    writeValue(valor: string | null): void {

        this.valor.set(valor || '');

        this.busqueda$.next('');

        this.resultados.set([]);

    }


    registerOnChange(
        fn: (valor: string) => void
    ): void {

        this.onChange = fn;

    }


    registerOnTouched(
        fn: () => void
    ): void {

        this.onTouched = fn;

    }


    marcarTocado(): void {

        this.onTouched();

    }


    setDisabledState(estado: boolean): void {

        this.deshabilitado.set(estado);

    }

}