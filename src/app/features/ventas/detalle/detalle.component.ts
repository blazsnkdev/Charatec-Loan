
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
    METODOS_ENTREGA,
    AGENCIAS_ENVIO,
    MetodoEntrega,
    AgenciaEnvio,
    CierreVentaInput,
    VentaSerieInput,
    generarSeriesVenta,
    normalizarSerie,
    seriesVentaCompletas,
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

    filasSeries: VentaSerieInput[] = [];

    get seriesCompletas(): boolean {
        return !!this.venta && seriesVentaCompletas(this.venta);
    }

    get seriesIngresadas(): number {
        return this.filasSeries.filter(f => normalizarSerie(f.serie)).length;
    }

    get errorSeries(): string | null {
        if (!this.filasSeries.length || this.filasSeries.length !== this.unidades) {
            return 'No se generaron todas las unidades de la venta.';
        }
        const valores = this.filasSeries.map(f => normalizarSerie(f.serie));
        if (valores.some(s => !s || s.length > 100)) {
            return 'Completa el número de serie de cada equipo.';
        }
        if (new Set(valores).size !== valores.length) {
            return 'Existen números de serie repetidos.';
        }
        return null;
    }

    nombreProductoSerie(fila: VentaSerieInput): string {
        return this.venta?.items.find(i => i.id === fila.venta_item_id)?.nombre || '—';
    }

    cantidadProductoSerie(fila: VentaSerieInput): number {
        return this.venta?.items.find(i => i.id === fila.venta_item_id)?.cantidad || 0;
    }

    serieRegistrada(fila: VentaSerieInput): boolean {
        return !!this.venta?.items.find(i => i.id === fila.venta_item_id)
            ?.series?.some(s => s.unidad === fila.unidad);
    }

    cambiarSerie(fila: VentaSerieInput, valor: string): void {
        if (this.busy || this.serieRegistrada(fila)) return;
        fila.serie = (valor || '').toUpperCase();
    }

    private prepararFilasSeries(): boolean {
        this.filasSeries = [];
        if (!this.venta) return false;
        try {
            this.filasSeries = generarSeriesVenta(this.venta);
            return true;
        } catch (e) {
            this.error = (e as { message?: string }).message || 'No fue posible preparar las series.';
            return false;
        }
    }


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
    // SELECTORES DE CIERRE
    // ==========================================

    readonly metodosEntrega = METODOS_ENTREGA;

    readonly agenciasEnvio = AGENCIAS_ENVIO;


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
    // FORMULARIO DE CIERRE DE VENTA
    // ==========================================

    cierre: CierreVentaInput = {

        metodo_entrega: '',

        agencia_envio: '',

        agencia_otra: '',

        observaciones_cierre: ''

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


    get esTikTok(): boolean {

        return this.venta?.canal === 'TIKTOK';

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

        return this.venta?.estado_entrega === 'PENDIENTE' &&
            (!this.esTikTok || this.saldo === 0);

    }


    // ==========================================
    // IDENTIFICAR VENTA PAGADA
    // ==========================================

    get ventaPagada(): boolean {

        return !!this.venta &&

            this.saldo === 0;

    }


    // ==========================================
    // IDENTIFICAR CIERRE REGISTRADO
    // ==========================================

    get cierreRegistrado(): boolean {

        return !!this.venta?.fecha_cierre &&

            !!this.venta?.metodo_entrega;

    }


    // ==========================================
    // DETECTAR ULTIMO ABONO DE TIKTOK
    // ==========================================

    get requiereCierre(): boolean {

        return (

            this.esTikTok &&

            this.puedeAbonar &&

            this.abonoValido &&

            Math.round(
                Number(this.abono.monto) * 100
            ) === Math.round(
                this.saldo * 100
            )

        );

    }


    // ==========================================
    // REINICIAR FORMULARIO DE CIERRE
    // ==========================================

    private reiniciarCierre(): void {

        this.cierre = {

            metodo_entrega: '',

            agencia_envio: '',

            agencia_otra: '',

            observaciones_cierre: ''

        };

    }


    // ==========================================
    // CAMBIAR METODO DE ENTREGA
    // ==========================================

    cambiarMetodoEntrega(
        metodo: MetodoEntrega | ''
    ): void {

        if (this.busy) return;

        this.cierre.metodo_entrega = metodo;

        this.cierre.agencia_envio = '';

        this.cierre.agencia_otra = '';

    }


    // ==========================================
    // CAMBIAR AGENCIA DE ENVIO
    // ==========================================

    cambiarAgenciaEnvio(
        agencia: AgenciaEnvio | ''
    ): void {

        if (this.busy) return;

        this.cierre.agencia_envio = agencia;

        if (agencia !== 'OTROS') {

            this.cierre.agencia_otra = '';

        }

    }


    // ==========================================
    // MODALIDAD DE ENTREGA
    // ==========================================

    get modalidadEntrega(): string {

        if (!this.venta?.metodo_entrega) {

            return '—';

        }

        if (this.venta.metodo_entrega === 'AGENCIA') {

            if (this.venta.agencia_envio === 'OTROS') {

                return this.venta.agencia_otra ||
                    'OTROS';

            }

            return this.venta.agencia_envio || '—';

        }

        return this.venta.metodo_entrega;

    }


    // ==========================================
    // VALIDAR DATOS DE CIERRE
    // ==========================================

    private validarCierre(): string | null {

        if (!this.requiereCierre) return null;


        const metodo = this.cierre.metodo_entrega;

        const agencia = this.cierre.agencia_envio;

        const otra =
            this.cierre.agencia_otra.trim();



        // METODO DE ENTREGA

        const metodos: readonly string[] =
            METODOS_ENTREGA;

        if (!metodos.includes(metodo)) {

            return 'Selecciona el método de entrega.';

        }


        // AGENCIA DE TRANSPORTE

        if (metodo === 'AGENCIA') {

            const agencias: readonly string[] =
                AGENCIAS_ENVIO;

            if (!agencias.includes(agencia)) {

                return 'Selecciona la agencia de transporte.';

            }

            if (agencia === 'OTROS') {

                if (!otra) {

                    return 'Ingresa el nombre de la agencia.';

                }

                if (otra.length > 150) {

                    return 'El nombre de la agencia no debe superar los 150 caracteres.';

                }

            }

        }


        return this.errorSeries;

    }


    get necesitaMetodoEntrega(): boolean {
        return this.esTikTok && this.puedeEntregar && !this.venta?.metodo_entrega;
    }

    get errorMetodoEntrega(): string | null {
        if (!this.necesitaMetodoEntrega) return null;
        const metodos: readonly string[] = METODOS_ENTREGA;
        const agencias: readonly string[] = AGENCIAS_ENVIO;
        if (!metodos.includes(this.cierre.metodo_entrega)) return 'Selecciona el método de entrega.';
        if (this.cierre.metodo_entrega === 'AGENCIA') {
            if (!agencias.includes(this.cierre.agencia_envio)) return 'Selecciona una agencia.';
            if (this.cierre.agencia_envio === 'OTROS' &&
                (!this.cierre.agencia_otra.trim() || this.cierre.agencia_otra.trim().length > 150))
                return 'Ingresa un nombre de agencia válido.';
        }
        return null;
    }

    get cierreValido(): boolean {

        return this.validarCierre() === null;

    }


    // ==========================================
    // ABRIR FORMULARIO DE ABONO
    // ==========================================

    abrirAbono(): void {

        if (!this.puedeAbonar || this.busy) return;

        this.error = '';

        this.mensaje = '';

        if (!this.prepararFilasSeries()) return;
        this.mostrarConfirmacion = false;
        this.mostrarAbono = true;

        this.abono = {

            monto: 0,

            medio: 'TRANSFERENCIA',

            operacion: ''

        };

        this.reiniciarCierre();

    }


    cancelarAbono(): void {

        if (this.busy) return;

        this.mostrarAbono = false;
        this.filasSeries = [];

        this.error = '';

        this.reiniciarCierre();

    }


    completarSaldo(): void {

        if (this.busy) return;

        this.abono.monto = this.saldo;

    }


    // ==========================================
    // VALIDAR MONTO DEL ABONO
    // ==========================================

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
    // REGISTRAR ABONO Y CIERRE DE VENTA
    // ==========================================

    async guardarAbono(): Promise<void> {

        if (

            !this.venta ||

            this.busy ||

            !this.puedeAbonar

        ) return;

        this.error = '';

        this.mensaje = '';


        // VALIDAR MONTO

        if (!this.abonoValido) {

            this.error =
                'El monto debe ser mayor a cero y no superar el saldo pendiente.';

            return;

        }


        // VALIDAR DATOS DE CIERRE

        const errorCierre = this.validarCierre();

        if (errorCierre) {

            this.error = errorCierre;

            return;

        }


        // IDENTIFICAR SI COMPLETA EL PAGO

        const esCierre = this.requiereCierre;


        // PREPARAR DATOS DE CIERRE

        const datosCierre: CierreVentaInput | null =
            esCierre

                ? {

                    metodo_entrega:
                        this.cierre.metodo_entrega,

                    agencia_envio:
                        this.cierre.metodo_entrega === 'AGENCIA'
                            ? this.cierre.agencia_envio
                            : '',

                    agencia_otra:
                        this.cierre.metodo_entrega === 'AGENCIA' &&
                        this.cierre.agencia_envio === 'OTROS'

                            ? this.cierre.agencia_otra.trim()

                            : '',

                    observaciones_cierre: '',
                    series: this.filasSeries.map(f => ({
                        ...f, serie: normalizarSerie(f.serie)
                    }))

                }

                : null;


        this.busy = true;

        try {

            await this.servicio.registrarAbonoConSeries(

                this.venta.id,

                Math.round(
                    Number(this.abono.monto) * 100
                ) / 100,

                this.abono.medio,

                this.abono.operacion.trim(),

                datosCierre

            );

        } catch (e) {

            this.error =
                (e as { message?: string }).message ||
                'No fue posible registrar el abono.';

            this.busy = false;

            this.cdr.markForCheck();

            return;

        }


        // LIMPIAR FORMULARIO

        this.mostrarAbono = false;

        this.reiniciarCierre();


        // MENSAJE DE CONFIRMACION

        this.mensaje = esCierre

            ? 'Pago completado al 100 %. Cierre de venta registrado correctamente.'

            : 'Abono registrado correctamente.';


        // ACTUALIZAR INFORMACION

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

        if (!this.prepararFilasSeries()) return;
        this.mostrarAbono = false;
        this.reiniciarCierre();
        this.mostrarConfirmacion = true;

    }


    cancelarConfirmacion(): void {

        if (!this.busy) {

            this.mostrarConfirmacion = false;
            this.filasSeries = [];

        }

    }


    async confirmarEntrega(): Promise<void> {

        if (

            !this.venta ||

            this.busy ||

            !this.puedeEntregar

        ) return;

        if (this.errorMetodoEntrega) {
            this.error = this.errorMetodoEntrega;
            return;
        }

        if (!this.seriesCompletas && this.errorSeries) {
            this.error = this.errorSeries;
            return;
        }

        this.busy = true;

        this.error = '';

        this.mensaje = '';

        try {

            const series = this.seriesCompletas ? [] : this.filasSeries;
            if (this.necesitaMetodoEntrega) {
                await this.servicio.confirmarEntregaPendiente(this.venta.id, series, this.cierre);
            } else {
                await this.servicio.confirmarEntregaConSeries(this.venta.id, series);
            }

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
