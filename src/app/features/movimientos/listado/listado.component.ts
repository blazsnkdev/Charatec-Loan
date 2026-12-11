import {
    Component,
    inject,
    OnInit,
    OnDestroy,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';

import {
    MovimientosService
} from '../../../core/services/movimientos.service';

import {
    Movimiento,
    FiltrosMovimiento,
    filtrosInicialesMovimiento,
    EMISORES,
    RECEPTORES,
    TIPOS,
    fecha,
    moneda,
    total
} from '../../../core/models/movimiento.model';



@Component({

    imports: [

        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatIconModule

    ],

    templateUrl: './listado.component.html',

    styleUrl: './listado.component.css'

})
export class ListadoComponent implements OnInit, OnDestroy {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly s =
        inject(MovimientosService);

    private readonly cd =
        inject(ChangeDetectorRef);


    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly emisores = EMISORES;

    readonly receptores = RECEPTORES;

    readonly tipos = TIPOS;

    readonly tamaniosPagina = [

        10, 15, 25, 50, 100

    ];

    readonly estados = [

        { valor: '', nombre: 'TODOS' },

        { valor: 'PENDIENTE', nombre: 'PENDIENTE' },

        { valor: 'RECIBIDO', nombre: 'RECIBIDO' }

    ];
    readonly estadosPago = [

    { valor: '', nombre: 'TODOS' },

    { valor: 'PENDIENTE', nombre: 'PENDIENTE' },

    { valor: 'PAGADO', nombre: 'PAGADO' },

    { valor: 'NO APLICA', nombre: 'NO APLICA' }

];


    // ==========================================
    // FILTROS
    // ==========================================

    filtros: FiltrosMovimiento =
        filtrosInicialesMovimiento();



    // ==========================================
    // ESTADOS
    // ==========================================

    rows: Movimiento[] = [];

    busy = false;

    error = '';

    private destruido = false;

    private consultaId = 0;
    private buscadorTimer?: ReturnType<typeof setTimeout>;


// ==========================================
// INDICADORES GENERALES
// ==========================================

documentosRegistrados = 0;

pendientes = 0;

pagadas = 0;

recibidos = 0;

    // ==========================================
    // PAGINACION
    // ==========================================

    page = 1;

    size = 10;

    totalRegistros = 0;


    get paginas(): number {

        return Math.max(

            1,

            Math.ceil(
                this.totalRegistros / this.size
            )

        );

    }


    get visibles(): Movimiento[] {

        return this.rows;

    }


    get desdeRegistro(): number {

        if (!this.totalRegistros) return 0;

        return (this.page - 1) * this.size + 1;

    }


    get hastaRegistro(): number {

        return Math.min(

            this.page * this.size,

            this.totalRegistros

        );

    }


    // ==========================================
    // FORMATOS
    // ==========================================

    fecha = fecha;

    moneda = moneda;

    total = total;


    numero(valor: number): string {

        return String(valor).padStart(6, '0');

    }


    // ==========================================
    // CICLO DE VIDA
    // ==========================================
// ==========================================
// SELECCION MULTIPLE DE MOVIMIENTOS
// ==========================================

seleccionados = new Set<string>();

modalPago = false;

confirmandoPago = false;

mensajePago = '';


// ==========================================
// VALIDAR MOVIMIENTOS SELECCIONABLES
// ==========================================

puedeSeleccionar(m: Movimiento): boolean {

    return (

        m.tipo === 'VENTA' &&

        !!m.recibido_at &&

        m.estado_pago === 'PENDIENTE'

    );

}


// ==========================================
// MOVIMIENTOS ELEGIBLES
// ==========================================

get seleccionables(): Movimiento[] {

    return this.rows.filter(m =>

        this.puedeSeleccionar(m)

    );

}


// ==========================================
// MOVIMIENTOS SELECCIONADOS
// ==========================================

get movimientosSeleccionados(): Movimiento[] {

    return this.rows.filter(m =>

        this.seleccionados.has(m.id) &&

        this.puedeSeleccionar(m)

    );

}


get cantidadSeleccionados(): number {

    return this.movimientosSeleccionados.length;

}


// ==========================================
// SELECCION GENERAL
// ==========================================

get todosSeleccionados(): boolean {

    return (

        this.seleccionables.length > 0 &&

        this.seleccionables.every(m =>

            this.seleccionados.has(m.id)

        )

    );

}


get seleccionParcial(): boolean {

    return (

        this.cantidadSeleccionados > 0 &&

        !this.todosSeleccionados

    );

}


// ==========================================
// SELECCION INDIVIDUAL
// ==========================================

seleccionarMovimiento(

    m: Movimiento,

    event: Event

): void {

    if (

        this.busy ||

        this.confirmandoPago ||

        this.modalPago ||

        !this.puedeSeleccionar(m)

    ) return;

    const checked =

        (event.target as HTMLInputElement).checked;

    if (checked) {

        this.seleccionados.add(m.id);

    } else {

        this.seleccionados.delete(m.id);

    }

}


// ==========================================
// SELECCIONAR TODA LA PAGINA
// ==========================================

seleccionarTodos(event: Event): void {

    if (

        this.busy ||

        this.confirmandoPago ||

        this.modalPago

    ) return;

    const checked =

        (event.target as HTMLInputElement).checked;

    this.seleccionados.clear();

    if (checked) {

        this.seleccionables.forEach(m =>

            this.seleccionados.add(m.id)

        );

    }

}


// ==========================================
// LIMPIAR SELECCION
// ==========================================

limpiarSeleccion(): void {

    if (

        this.confirmandoPago ||

        this.modalPago

    ) return;

    this.seleccionados.clear();

}


// ==========================================
// TOTAL SELECCIONADO EN DOLARES
// ==========================================

get totalSeleccionadoUSD(): number {

    return this.movimientosSeleccionados

        .filter(m => m.moneda === 'USD')

        .reduce(

            (suma, m) => suma +

                Math.round(total(m) * 100),

            0

        ) / 100;

}


// ==========================================
// TOTAL SELECCIONADO EN SOLES
// ==========================================

get totalSeleccionadoPEN(): number {

    return this.movimientosSeleccionados

        .filter(m => m.moneda === 'PEN')

        .reduce(

            (suma, m) => suma +

                Math.round(total(m) * 100),

            0

        ) / 100;

}


get totalSinMoneda(): number {

    return this.movimientosSeleccionados

        .filter(m => !m.moneda)

        .reduce(

            (suma, m) => suma +

                Math.round(total(m) * 100),

            0

        ) / 100;

}


get haySinMoneda(): boolean {

    return this.movimientosSeleccionados

        .some(m => !m.moneda);

}


// ==========================================
// ABRIR MODAL DE CONFIRMACION
// ==========================================

abrirModalPago(): void {

    if (

        this.busy ||

        this.confirmandoPago ||

        !this.cantidadSeleccionados

    ) return;

    clearTimeout(this.buscadorTimer);

    this.error = '';

    this.mensajePago = '';

    this.modalPago = true;

}


// ==========================================
// CERRAR MODAL
// ==========================================

cerrarModalPago(): void {

    if (this.confirmandoPago) return;

    this.modalPago = false;

}


// ==========================================
// CONFIRMAR PAGO MULTIPLE
// ==========================================

async confirmarPago(): Promise<void> {

    if (

        this.confirmandoPago ||

        this.busy ||

        !this.modalPago ||

        !this.cantidadSeleccionados

    ) return;

    const ids = this.movimientosSeleccionados

        .map(m => m.id);

    this.confirmandoPago = true;

    this.error = '';

    this.mensajePago = '';

    try {

        const cantidad =

            await this.s.confirmarPago(ids);

        this.seleccionados.clear();

        this.modalPago = false;

        this.mensajePago =

            `${cantidad} movimiento(s) marcado(s) como PAGADO correctamente.`;

    } catch (e) {

        this.error =

            (e as Error).message ||

            'No fue posible confirmar el pago.';

        return;

    } finally {

        this.confirmandoPago = false;

        this.cd.markForCheck();

    }

    await this.actualizar();

}

    ngOnInit(): void {

        void this.actualizar();

    }

ngOnDestroy(): void {

    this.destruido = true;

    this.consultaId++;

    clearTimeout(this.buscadorTimer);

}


async cargarIndicadores(): Promise<void> {

    const base = {

        ...filtrosInicialesMovimiento(),

        estado: '' as const,

        estadoPago: '' as const

    };

    const [

        todos,

        pendientes,

        pagadas,

        recibidos

    ] = await Promise.all([

        // TOTAL REGISTRADOS

        this.s.listarFiltrado({

            ...base

        }, 0, 10),


        // VENTAS PENDIENTES DE PAGO

        this.s.listarFiltrado({

            ...base,

            tipo: 'VENTA',

            estadoPago: 'PENDIENTE'

        }, 0, 10),


        // VENTAS PAGADAS

        this.s.listarFiltrado({

            ...base,

            tipo: 'VENTA',

            estadoPago: 'PAGADO'

        }, 0, 10),


        // MOVIMIENTOS RECEPCIONADOS

        this.s.listarFiltrado({

            ...base,

            estado: 'RECIBIDO'

        }, 0, 10)

    ]);

    if (this.destruido) return;

    this.documentosRegistrados = todos.total;

    this.pendientes = pendientes.total;

    this.pagadas = pagadas.total;

    this.recibidos = recibidos.total;

    this.cd.markForCheck();

}


async aplicarFiltros(): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
    clearTimeout(this.buscadorTimer);

    this.page = 1;

    await this.cargar();

}

buscar(valor: string): void {
if (this.modalPago || this.confirmandoPago) return;
    this.filtros.buscar = valor;

    clearTimeout(this.buscadorTimer);

    this.buscadorTimer = setTimeout(() => {

        void this.aplicarFiltros();

    }, 350);

}

async limpiarFiltros(): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
    clearTimeout(this.buscadorTimer);

    this.filtros = filtrosInicialesMovimiento();

    this.page = 1;

    await this.cargar();

}

    // ==========================================
    // CONSULTAR MOVIMIENTOS
    // ==========================================

    async cargar(): Promise<void> {

if (

    this.destruido ||

    this.confirmandoPago ||

    this.modalPago

) return;

this.seleccionados.clear();

const idConsulta = ++this.consultaId;

        this.busy = true;

        this.error = '';

        try {


            const filtros = {

                ...this.filtros

            };

            let resultado =

                await this.s.listarFiltrado(

                    filtros,

                    this.page - 1,

                    this.size

                );

            if (
                this.destruido ||
                idConsulta !== this.consultaId
            ) return;


            const ultimaPagina = Math.max(

                1,

                Math.ceil(
                    resultado.total / this.size
                )

            );


            if (this.page > ultimaPagina) {

                this.page = ultimaPagina;

                resultado =

                    await this.s.listarFiltrado(

                        filtros,

                        this.page - 1,

                        this.size

                    );

            }

            if (
                this.destruido ||
                idConsulta !== this.consultaId
            ) return;

            this.rows = resultado.registros;

            this.totalRegistros = resultado.total;

        } catch (e) {

            if (
                this.destruido ||
                idConsulta !== this.consultaId
            ) return;

            this.rows = [];

            this.totalRegistros = 0;

            this.error =

                (e as Error).message ||

                'No fue posible consultar los movimientos.';

        } finally {

            if (
                !this.destruido &&
                idConsulta === this.consultaId
            ) {

                this.busy = false;

                this.cd.markForCheck();

            }

        }

    }


    // ==========================================
    // ACTUALIZACION MANUAL
    // ==========================================

    async actualizar(): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
        if (this.busy || this.destruido) return;

        try {

            await Promise.all([

                this.cargar(),

                this.cargarIndicadores()

            ]);

        } catch (e) {

            if (this.destruido) return;

            this.error =

                (e as Error).message ||

                'No fue posible actualizar los indicadores.';

            this.cd.markForCheck();

        }

    }


    // ==========================================
    // CAMBIAR FILAS POR PAGINA
    // ==========================================

    async cambiarTamanioPagina(

        valor: number

    ): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
        if (this.busy) return;

        const cantidad = Number(valor);

        if (!this.tamaniosPagina.includes(cantidad)) {

            return;

        }

        this.size = cantidad;

        this.page = 1;

        await this.cargar();

    }


    // ==========================================
    // PAGINA ANTERIOR
    // ==========================================

    async anterior(): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
        if (this.busy || this.page <= 1) return;

        this.page--;

        await this.cargar();

    }


    // ==========================================
    // PAGINA SIGUIENTE
    // ==========================================

    async siguiente(): Promise<void> {
if (this.modalPago || this.confirmandoPago) return;
        if (

            this.busy ||

            this.page >= this.paginas

        ) return;

        this.page++;

        await this.cargar();

    }

}
