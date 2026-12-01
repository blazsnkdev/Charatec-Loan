
import {
    Component,
    inject,
    ChangeDetectorRef,
    OnDestroy
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';

import {
    OpcionesExportacion,
    FormatoExportacion,
    fechaActualPeru
} from '../../../core/models/reporte.model';

import {
    ReportesService
} from '../../../core/services/reportes.service';

import {
    ExportacionService
} from '../../../core/services/exportacion.service';


// ==========================================
// MODELOS INTERNOS
// ==========================================

type GrupoExportacion =
    Exclude<keyof OpcionesExportacion, 'formato'>;


interface GrupoData {

    clave: GrupoExportacion;

    titulo: string;

    descripcion: string;

    icono: string;

}


interface FormatoData {

    valor: FormatoExportacion;

    titulo: string;

    extension: string;

    descripcion: string;

}


@Component({

    selector: 'app-exportar',

    standalone: true,

    imports: [

        FormsModule,

        MatButtonModule,

        MatCheckboxModule,

        MatRadioModule,

        MatIconModule

    ],

    templateUrl: './exportar.component.html',

    styleUrl: './exportar.component.css'

})
export class ExportarComponent implements OnDestroy {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly reportes =
        inject(ReportesService);

    private readonly exportacion =
        inject(ExportacionService);

    private readonly cdr =
        inject(ChangeDetectorRef);


    // ==========================================
    // ESTADOS
    // ==========================================

    busy = false;

    error = '';

    mensaje = '';

    etapa = '';

    private destruido = false;


    // ==========================================
    // CONFIGURACION DE EXPORTACION
    // ==========================================

    opciones: OpcionesExportacion = {

        ventas: true,

        productos: true,

        abonos: true,

        movimientos: true,

        equipos: true,

        clientes: true,

        formato: 'EXCEL'

    };


    // ==========================================
    // GRUPOS DE INFORMACION
    // ==========================================

    readonly grupos: GrupoData[] = [

        {

            clave: 'ventas',

            titulo: 'Ventas y separaciones',

            descripcion:
                'Historial de operaciones comerciales, estados e importes.',

            icono: 'shopping_cart'

        },

        {

            clave: 'productos',

            titulo: 'Productos vendidos',

            descripcion:
                'Detalle de productos, cantidades, precios e importes.',

            icono: 'inventory_2'

        },

        {

            clave: 'abonos',

            titulo: 'Historial de abonos',

            descripcion:
                'Pagos registrados, medios de pago y números de operación.',

            icono: 'payments'

        },

        {

            clave: 'movimientos',

            titulo: 'Movimientos y préstamos',

            descripcion:
                'Operaciones internas, emisores, receptores y estados.',

            icono: 'swap_horiz'

        },

        {

            clave: 'equipos',

            titulo: 'Equipos y números de serie',

            descripcion:
                'Equipos registrados en movimientos y sus números de serie.',

            icono: 'qr_code'

        },

        {

            clave: 'clientes',

            titulo: 'Datos de clientes',

            descripcion:
                'Información de contacto agrupada por documento.',

            icono: 'groups'

        }

    ];


    // ==========================================
    // FORMATOS DISPONIBLES
    // ==========================================

    readonly formatos: FormatoData[] = [

        {

            valor: 'EXCEL',

            titulo: 'Microsoft Excel',

            extension: 'XLSX',

            descripcion:
                'Libro editable con hojas independientes, filtros y encabezados.'

        },

        {

            valor: 'CSV',

            titulo: 'CSV comprimido',

            extension: 'ZIP',

            descripcion:
                'Archivos CSV independientes dentro de un archivo comprimido.'

        },

        {

            valor: 'JSON',

            titulo: 'Datos estructurados',

            extension: 'JSON',

            descripcion:
                'Información comercial organizada en formato JSON.'

        }

    ];


    // ==========================================
    // GRUPOS SELECCIONADOS
    // ==========================================

    get cantidadSeleccionados(): number {

        return this.grupos.filter(

            g => this.opciones[g.clave]

        ).length;

    }


    get todosSeleccionados(): boolean {

        return this.cantidadSeleccionados ===

            this.grupos.length;

    }


    get puedeExportar(): boolean {

        return !this.busy &&

            this.cantidadSeleccionados > 0;

    }


    // ==========================================
    // NOMBRE DEL ARCHIVO
    // ==========================================

    get nombreArchivo(): string {

        let extension = 'xlsx';

        switch (this.opciones.formato) {

            case 'CSV':

                extension = 'zip';

                break;

            case 'JSON':

                extension = 'json';

                break;

        }

        return `CHARATEC_DATA_${fechaActualPeru()}.${extension}`;

    }


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

    ngOnDestroy(): void {

        this.destruido = true;

    }


    // ==========================================
    // SELECCIONAR GRUPO
    // ==========================================

    cambiarGrupo(

        clave: GrupoExportacion,

        valor: boolean

    ): void {

        if (this.busy) return;

        this.opciones[clave] = valor;

        this.limpiarMensajes();

    }


    // ==========================================
    // SELECCIONAR TODOS LOS GRUPOS
    // ==========================================

    seleccionarTodos(): void {

        if (this.busy) return;

        const valor = !this.todosSeleccionados;

        for (const grupo of this.grupos) {

            this.opciones[grupo.clave] = valor;

        }

        this.limpiarMensajes();

    }


    // ==========================================
    // CAMBIAR FORMATO
    // ==========================================

    cambiarFormato(

        formato: FormatoExportacion

    ): void {

        if (this.busy) return;

        this.opciones.formato = formato;

        this.limpiarMensajes();

    }


    // ==========================================
    // LIMPIAR MENSAJES
    // ==========================================

    private limpiarMensajes(): void {

        this.error = '';

        this.mensaje = '';

    }


    // ==========================================
    // RESTABLECER CONFIGURACION
    // ==========================================

    restablecer(): void {

        if (this.busy) return;

        this.opciones = {

            ventas: true,

            productos: true,

            abonos: true,

            movimientos: true,

            equipos: true,

            clientes: true,

            formato: 'EXCEL'

        };

        this.limpiarMensajes();

    }


    // ==========================================
    // EXPORTAR DATA GENERAL
    // ==========================================

    async descargar(): Promise<void> {

        if (!this.puedeExportar) return;

        this.limpiarMensajes();

        this.busy = true;

        this.etapa =
            'Consultando información de Supabase...';

        const opciones = {

            ...this.opciones

        };


        try {

            // RECUPERAR INFORMACION

            const data =

                await this.reportes.obtenerDataGeneral();


            if (this.destruido) return;


            // GENERAR ARCHIVO

            this.etapa =
                'Preparando archivo de exportación...';

            this.cdr.detectChanges();


            await this.exportacion.exportarGeneral(

                data,

                opciones

            );


            if (this.destruido) return;


            // FINALIZAR

            this.mensaje =

                `Archivo generado correctamente: ${this.nombreArchivo}`;

        } catch (e) {

            if (this.destruido) return;

            const err = e as {

                message?: string

            };

            this.error =

                err.message ||

                'No fue posible exportar la información.';

        } finally {

            this.busy = false;

            this.etapa = '';

            if (!this.destruido) {

                this.cdr.detectChanges();

            }

        }

    }

}
