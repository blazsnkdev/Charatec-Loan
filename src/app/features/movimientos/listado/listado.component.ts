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

    ngOnInit(): void {

        void this.actualizar();

    }

ngOnDestroy(): void {

    this.destruido = true;

    this.consultaId++;

    clearTimeout(this.buscadorTimer);

}


    // ==========================================
    // OBTENER INDICADORES
    // ==========================================

    async cargarIndicadores(): Promise<void> {

        const base = {

            ...filtrosInicialesMovimiento(),

            estado: '' as const

        };

        const [

            todos,

            pendientes,

            recibidos

        ] = await Promise.all([

            this.s.listarFiltrado({

                ...base,

                estado: ''

            }, 0, 10),

            this.s.listarFiltrado({

                ...base,

                estado: 'PENDIENTE'

            }, 0, 10),

            this.s.listarFiltrado({

                ...base,

                estado: 'RECIBIDO'

            }, 0, 10)

        ]);

        if (this.destruido) return;

        this.documentosRegistrados = todos.total;

        this.pendientes = pendientes.total;

        this.recibidos = recibidos.total;

        this.cd.markForCheck();

    }


async aplicarFiltros(): Promise<void> {

    clearTimeout(this.buscadorTimer);

    this.page = 1;

    await this.cargar();

}

buscar(valor: string): void {

    this.filtros.buscar = valor;

    clearTimeout(this.buscadorTimer);

    this.buscadorTimer = setTimeout(() => {

        void this.aplicarFiltros();

    }, 350);

}

async limpiarFiltros(): Promise<void> {

    clearTimeout(this.buscadorTimer);

    this.filtros = filtrosInicialesMovimiento();

    this.page = 1;

    await this.cargar();

}

    // ==========================================
    // CONSULTAR MOVIMIENTOS
    // ==========================================

    async cargar(): Promise<void> {

        if (this.destruido) return;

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

        if (this.busy || this.page <= 1) return;

        this.page--;

        await this.cargar();

    }


    // ==========================================
    // PAGINA SIGUIENTE
    // ==========================================

    async siguiente(): Promise<void> {

        if (

            this.busy ||

            this.page >= this.paginas

        ) return;

        this.page++;

        await this.cargar();

    }

}
