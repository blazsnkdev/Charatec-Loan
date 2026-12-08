import {
    Component,
    inject,
    OnInit,
    OnDestroy,
    ChangeDetectorRef,
    DestroyRef
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { A11yModule } from '@angular/cdk/a11y';

import { FormsModule } from '@angular/forms';
import {
    RouterLink,
    ActivatedRoute
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import {
    Venta,
    CANALES_VENTA,
    TIPOS_VENTA,
    soles,
    fechaVenta,
    totalAbonado,
    saldoVenta,
    estadoPago,
    hoyPeru
} from '../../../core/models/venta.model';

import {
    VentasService,
    FiltrosVentas
} from '../../../core/services/ventas.service';


@Component({

    selector: 'app-listado-ventas',

imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    A11yModule
],

    templateUrl: './listado.component.html',

    styleUrl: './listado.component.css'

})
export class ListadoComponent implements OnInit, OnDestroy {

// ==========================================
// SERVICIOS
// ==========================================

private readonly servicio = inject(VentasService);

private readonly route = inject(ActivatedRoute);

private readonly cdr = inject(ChangeDetectorRef);

private readonly destroyRef = inject(DestroyRef);

    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly canales = CANALES_VENTA;

    readonly tipos = TIPOS_VENTA;

    readonly estados = [
        'PENDIENTE',
        'ENTREGADO',
        'CANCELADO'
    ] as const;

    get estadosDisponibles() {

    if (this.filtros.tipo === 'SEPARACION') {

        return this.estados.filter(
            estado => estado !== 'ENTREGADO'
        );

    }

    return this.estados;

}

    readonly tamanosPagina = [
        10, 15, 25, 50, 100
    ];


    // ==========================================
    // FUNCIONES DEL MODELO
    // ==========================================

    soles = soles;

    fecha = fechaVenta;

    totalAbonado = totalAbonado;

    saldoVenta = saldoVenta;

    estadoPago = estadoPago;


    // ==========================================
    // ESTADOS
    // ==========================================

    ventas: Venta[] = [];
// ==========================================
// SELECCION Y VISUALIZACION DE ARTICULOS
// ==========================================

seleccionados = new Set<string>();

popupArticulosVisible = false;

cargandoArticulos = false;

errorArticulos = '';

articulosSeleccionados: {
    nombre: string;
    precio: number;
}[] = [];

private solicitudArticulos = 0;
    cargando = false;

    error = '';

    private solicitud = 0;

    private destruido = false;

    private temporizadorBusqueda:
        ReturnType<typeof setTimeout> | undefined;


    // ==========================================
    // FILTROS
    // ==========================================

    filtros: FiltrosVentas = {

        canal: '',

        tipo: '',

        estado: '',

        desde: '',

        hasta: '',

        buscar: ''

    };


    // ==========================================
    // PAGINACION
    // ==========================================

    pagina = 0;

    limite = 10;

    totalRegistros = 0;


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

ngOnInit(): void {

    this.route.queryParamMap.subscribe(params => {

        const estado = params.get('estado');

        this.filtros.estado =

            estado === 'PENDIENTE' ||
            estado === 'ENTREGADO' ||
            estado === 'CANCELADO'

                ? estado
                : '';

        this.pagina = 0;

        void this.cargar();

    });

}


    ngOnDestroy(): void {

        this.destruido = true;

        this.solicitud++;

        clearTimeout(this.temporizadorBusqueda);

    }


    // ==========================================
    // CONSULTAR VENTAS
    // ==========================================

async cargar(): Promise<void> {

    this.seleccionados.clear();

    const actual = ++this.solicitud;

        this.error = '';

        if (

            this.filtros.desde &&
            this.filtros.hasta &&
            this.filtros.desde > this.filtros.hasta

        ) {

            this.error =
                'La fecha inicial no puede ser mayor a la fecha final.';

            this.cargando = false;

            return;

        }

        this.cargando = true;

        try {

const resultado = await this.servicio.listar(

    { ...this.filtros },

    this.pagina,

    this.limite,

    true

);

            if (actual !== this.solicitud) return;

            this.ventas = resultado.registros;

            this.totalRegistros = resultado.total;

            if (

                this.pagina > 0 &&
                this.pagina >= this.totalPaginas

            ) {

                this.pagina = Math.max(
                    0,
                    this.totalPaginas - 1
                );

                await this.cargar();

                return;

            }

        } catch (e) {

            if (actual !== this.solicitud) return;

            const err = e as { message?: string };

            this.error = err.message ||
                'No fue posible cargar las ventas.';

            this.ventas = [];

            this.totalRegistros = 0;

        } finally {

            if (
                actual === this.solicitud &&
                !this.destruido
            ) {

                this.cargando = false;

                this.cdr.markForCheck();

            }

        }

    }


    // ==========================================
    // APLICAR FILTROS
    // ==========================================
cambiarTipoOperacion(): void {

    if (
        this.filtros.tipo === 'SEPARACION' &&
        this.filtros.estado === 'ENTREGADO'
    ) {

        this.filtros.estado = '';

    }

    this.aplicarFiltros();

}
    aplicarFiltros(): void {

        clearTimeout(this.temporizadorBusqueda);

        this.pagina = 0;

        void this.cargar();

    }


    buscar(texto: string): void {

        this.filtros.buscar = texto;

        clearTimeout(this.temporizadorBusqueda);

        this.temporizadorBusqueda = setTimeout(

            () => this.aplicarFiltros(),

            350

        );

    }


    limpiarFiltros(): void {

        this.filtros = {

            canal: '',

            tipo: '',

            estado: '',

            desde: '',

            hasta: '',

            buscar: ''

        };

        this.aplicarFiltros();

    }


    // ==========================================
    // INDICADORES DE LA PAGINA ACTUAL
    // ==========================================

    get cantidadVentas(): number {

        return this.ventas.filter(

            v => v.tipo === 'VENTA' &&
                v.estado_entrega !== 'CANCELADO'

        ).length;

    }


    get cantidadSeparaciones(): number {

        return this.ventas.filter(

            v => v.tipo === 'SEPARACION' &&
                v.estado_entrega !== 'CANCELADO'

        ).length;

    }


    get importeTotal(): number {

        return this.ventas

            .filter(
                v => v.estado_entrega !== 'CANCELADO'
            )

            .reduce(
                (suma, v) =>
                    suma + Math.round(Number(v.total) * 100),
                0
            ) / 100;

    }


    get importePendiente(): number {

        return this.ventas

            .filter(
                v => v.estado_entrega !== 'CANCELADO'
            )

            .reduce(
                (suma, v) =>
                    suma + Math.round(saldoVenta(v) * 100),
                0
            ) / 100;

    }


    // ==========================================
    // CONTROL DE PAGINACION
    // ==========================================

    get totalPaginas(): number {

        return Math.max(

            1,

            Math.ceil(
                this.totalRegistros / this.limite
            )

        );

    }


    get desdeRegistro(): number {

        return this.totalRegistros === 0

            ? 0

            : this.pagina * this.limite + 1;

    }


    get hastaRegistro(): number {

        return Math.min(

            (this.pagina + 1) * this.limite,

            this.totalRegistros

        );

    }


    cambiarLimite(valor: number): void {

        this.limite = Number(valor);

        this.pagina = 0;

        void this.cargar();

    }


    anterior(): void {

        if (
            this.pagina <= 0 ||
            this.cargando
        ) return;

        this.pagina--;

        void this.cargar();

    }


    siguiente(): void {

        if (

            this.pagina + 1 >= this.totalPaginas ||
            this.cargando

        ) return;

        this.pagina++;

        void this.cargar();

    }

// ==========================================
// SELECCION DE VENTAS
// ==========================================

get todosSeleccionados(): boolean {

    return this.ventas.length > 0 &&
        this.ventas.every(
            v => this.seleccionados.has(v.id)
        );

}

seleccionarVenta(v: Venta, checked: boolean): void {

    if (this.cargando || this.popupArticulosVisible) return;

    if (checked) {

        this.seleccionados.add(v.id);

    } else {

        this.seleccionados.delete(v.id);

    }

}

seleccionarTodos(checked: boolean): void {

    if (this.cargando || this.popupArticulosVisible) return;

    this.seleccionados.clear();

    if (checked) {

        for (const venta of this.ventas) {

            this.seleccionados.add(venta.id);

        }

    }

}


// ==========================================
// VISUALIZAR ARTICULOS POR UNIDAD
// ==========================================

async abrirArticulos(): Promise<void> {

    if (
        this.cargando ||
        this.popupArticulosVisible ||
        !this.seleccionados.size
    ) return;

    const ids = this.ventas
        .filter(v => this.seleccionados.has(v.id))
        .map(v => v.id);

    const solicitud = ++this.solicitudArticulos;

    this.popupArticulosVisible = true;
    this.cargandoArticulos = true;
    this.errorArticulos = '';
    this.articulosSeleccionados = [];

    try {

        const articulos =
            await this.servicio.listarArticulosSeleccionados(ids);

        if (
            solicitud !== this.solicitudArticulos ||
            this.destruido
        ) return;

        this.articulosSeleccionados = articulos;

    } catch (e) {

        if (
            solicitud !== this.solicitudArticulos ||
            this.destruido
        ) return;

        this.errorArticulos =
            (e as { message?: string })?.message ||
            'No fue posible consultar los artículos.';

    } finally {

        if (
            solicitud === this.solicitudArticulos &&
            !this.destruido
        ) {

            this.cargandoArticulos = false;
            this.cdr.markForCheck();

        }

    }

}

cerrarArticulos(): void {

    this.solicitudArticulos++;

    this.popupArticulosVisible = false;
    this.cargandoArticulos = false;
    this.errorArticulos = '';
    this.articulosSeleccionados = [];

}
    // ==========================================
    // NUMERO DE DOCUMENTO
    // ==========================================

    numero(v: Venta): string {

        return String(v.numero).padStart(6, '0');

    }


    // ==========================================
    // FECHAS DE ENTREGA
    // ==========================================

    entregaVencida(v: Venta): boolean {

        return v.estado_entrega === 'PENDIENTE' &&
            v.fecha_entrega < hoyPeru();

    }


    entregaHoy(v: Venta): boolean {

        return v.estado_entrega === 'PENDIENTE' &&
            v.fecha_entrega === hoyPeru();

    }

}
