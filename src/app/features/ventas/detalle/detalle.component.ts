import { VentaPdfService } from '../../../core/services/venta-pdf.service';
import {
    Component,
    inject, 
    OnInit,
    ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
    ActivatedRoute,
    RouterLink
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import {
    Venta,
    MedioPago,
    MEDIOS_PAGO,
    soles,
    fechaVenta,
    totalAbonado,
    saldoVenta,
    estadoPago,
    importeItem,
    hoyPeru
} from '../../../core/models/venta.model';

import {
    VentasService
} from '../../../core/services/ventas.service';


@Component({

    selector: 'app-detalle-venta',

    imports: [
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule
    ],

    templateUrl: './detalle.component.html',

    styleUrl: './detalle.component.css'

})
export class DetalleComponent implements OnInit {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio = inject(VentasService);

    private readonly route = inject(ActivatedRoute);

    private readonly cdr = inject(ChangeDetectorRef);

    private readonly pdf = inject(VentaPdfService);

    descargandoPdf = false;
    // ==========================================
    // ESTADOS
    // ==========================================

    venta: Venta | null = null;

    id = '';

    cargando = true;

    busy = false;

    error = '';

    mensaje = '';

    mostrarAbono = false;

    mostrarConfirmacion = false;


    // ==========================================
    // FUNCIONES DEL MODELO
    // ==========================================

    soles = soles;

    fecha = fechaVenta;

    totalAbonado = totalAbonado;

    saldoVenta = saldoVenta;

    estadoPago = estadoPago;

    importeItem = importeItem;

    readonly mediosPago = MEDIOS_PAGO;


    // ==========================================
    // FORMULARIO DE ABONO
    // ==========================================

    abono: {
        monto: number;
        medio: MedioPago;
        operacion: string;
    } = {

        monto: 0,

        medio: 'TRANSFERENCIA',

        operacion: ''

    };


    // ==========================================
    // INICIALIZACION
    // ==========================================

    ngOnInit(): void {

        this.id =
            this.route.snapshot.paramMap.get('id') || '';

        void this.cargar();

    }


// ==========================================
// DESCARGAR PDF DE SEPARACION
// ==========================================

async descargarPdf(): Promise<void> {

    if (

        !this.venta ||

        !this.esSeparacion ||

        this.descargandoPdf ||

        this.busy ||

        this.cargando

    ) return;

    this.descargandoPdf = true;

    this.error = '';

    try {

        await this.pdf.descargar(this.venta);

    } catch (e) {

        this.error =
            (e as { message?: string }).message ||
            'No fue posible generar el PDF.';

    } finally {

        this.descargandoPdf = false;

        this.cdr.markForCheck();

    }

}

    // ==========================================
    // CONSULTAR VENTA
    // ==========================================

    async cargar(): Promise<void> {

        this.cargando = true;

        this.error = '';

        try {

            if (!this.id) {

                throw new Error(
                    'No se encontró el identificador de la venta.'
                );

            }

            this.venta =
                await this.servicio.detalle(this.id);

        } catch (e) {

            this.error =
                (e as { message?: string }).message ||
                'No fue posible consultar la venta.';

        } finally {

            this.cargando = false;

            this.cdr.markForCheck();

        }

    }


    // ==========================================
    // INFORMACION GENERAL
    // ==========================================

    get numero(): string {

        return String(
            this.venta?.numero || 0
        ).padStart(6, '0');

    }


    get esSeparacion(): boolean {

        return this.venta?.tipo === 'SEPARACION';

    }


    get total(): number {

        return Number(this.venta?.total || 0);

    }


    get abonado(): number {

        return this.venta
            ? totalAbonado(this.venta)
            : 0;

    }


    get saldo(): number {

        return this.venta
            ? saldoVenta(this.venta)
            : 0;

    }


    get porcentajePagado(): number {

        if (this.total <= 0) return 0;

        return Math.min(
            100,
            this.abonado / this.total * 100
        );

    }


    get unidades(): number {

        return (this.venta?.items || []).reduce(

            (suma, item) =>
                suma + item.cantidad,

            0

        );

    }


    get entregaVencida(): boolean {

        return !!this.venta &&

            this.venta.estado_entrega === 'PENDIENTE' &&

            this.venta.fecha_entrega < hoyPeru();

    }


    get puedeAbonar(): boolean {

        return !!this.venta &&

            this.venta.estado_entrega !== 'CANCELADO' &&

            this.saldo > 0;

    }


    get puedeEntregar(): boolean {

        return this.venta?.estado_entrega === 'PENDIENTE';

    }


    // ==========================================
    // ABRIR FORMULARIO DE ABONO
    // ==========================================

    abrirAbono(): void {

        if (!this.puedeAbonar || this.busy) return;

        this.error = '';

        this.mensaje = '';

        this.mostrarAbono = true;

        this.abono = {

            monto: 0,

            medio: 'TRANSFERENCIA',

            operacion: ''

        };

    }


    cancelarAbono(): void {

        if (this.busy) return;

        this.mostrarAbono = false;

        this.error = '';

    }


    completarSaldo(): void {

        this.abono.monto = this.saldo;

    }


    get abonoValido(): boolean {

        const monto = Number(this.abono.monto);

        return Number.isFinite(monto) &&

            monto > 0 &&

            Math.round(monto * 100) > 0 &&

            Math.round(monto * 100) <=
                Math.round(this.saldo * 100);

    }


    get saldoDespuesAbono(): number {

        return Math.max(

            0,

            Math.round(

                (this.saldo -
                    Number(this.abono.monto || 0)) * 100

            ) / 100

        );

    }


    // ==========================================
    // REGISTRAR ABONO
    // ==========================================

    async guardarAbono(): Promise<void> {

        if (

            !this.venta ||

            this.busy ||

            !this.puedeAbonar

        ) return;

        this.error = '';

        this.mensaje = '';

        if (!this.abonoValido) {

            this.error =
                'El monto debe ser mayor a cero y no superar el saldo pendiente.';

            return;

        }

        this.busy = true;

        try {

            await this.servicio.registrarAbono(

                this.venta.id,

                Math.round(
                    Number(this.abono.monto) * 100
                ) / 100,

                this.abono.medio,

                this.abono.operacion.trim()

            );

        } catch (e) {

            this.error =
                (e as { message?: string }).message ||
                'No fue posible registrar el abono.';

            this.busy = false;

            this.cdr.markForCheck();

            return;

        }

        this.mostrarAbono = false;

        this.mensaje =
            'Abono registrado correctamente.';

        await this.cargar();

        this.busy = false;

        this.cdr.markForCheck();

    }


    // ==========================================
    // CONFIRMACION DE ENTREGA
    // ==========================================

    abrirConfirmacion(): void {

        if (!this.puedeEntregar || this.busy) return;

        this.error = '';

        this.mostrarConfirmacion = true;

    }


    cancelarConfirmacion(): void {

        if (!this.busy) {

            this.mostrarConfirmacion = false;

        }

    }


    async confirmarEntrega(): Promise<void> {

        if (

            !this.venta ||

            this.busy ||

            !this.puedeEntregar

        ) return;

        this.busy = true;

        this.error = '';

        this.mensaje = '';

        try {

            await this.servicio.confirmarEntrega(
                this.venta.id
            );

        } catch (e) {

            this.error =
                (e as { message?: string }).message ||
                'No fue posible confirmar la entrega.';

            this.busy = false;

            this.cdr.markForCheck();

            return;

        }

        this.mostrarConfirmacion = false;

        this.mensaje =
            'Entrega registrada correctamente.';

        await this.cargar();

        this.busy = false;

        this.cdr.markForCheck();

    }

}
