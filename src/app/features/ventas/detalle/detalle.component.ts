import { MatIconModule } from '@angular/material/icon';
import { VentaPdfService } from '../../../core/services/venta-pdf.service';

import {
    Component,
    inject,
    OnInit,
    ChangeDetectorRef
} from '@angular/core';

import { Location } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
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
        A11yModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatIconModule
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
    private readonly location = inject(Location);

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
    abonoGuardado = false;
    abonoPorVerificar = false;
    importeGuardado = 0;
    indiceSerie = 0;
    mostrarCancelacion = false;
    motivoCancelacion = '';
    errorCancelacion = '';
    get filaSerieActual(): VentaSerieInput | undefined {
        return this.filasSeries[this.indiceSerie];
    }

    moverSerie(delta: number): void {
        if (this.busy) return;
        this.indiceSerie = Math.max(0, Math.min(this.filasSeries.length - 1, this.indiceSerie + delta));
    }

    get puedeCancelar(): boolean {

        return this.venta?.estado_entrega === 'PENDIENTE'
            && this.esCanalDirecto
            && !this.venta?.fecha_entregado
            && !this.abonoPorVerificar;

    }
    mostrarConfirmacion = false;
    fechaEntregaReal = hoyPeru();

    get fechaMaximaEntregaReal(): string {
        return hoyPeru();
    }

    get fechaMinimaEntregaReal(): string {
        const valor = this.venta?.fecha_venta;
        if (!valor) return '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
        const fecha = new Date(valor);
        if (!Number.isFinite(fecha.getTime())) return '';
        const partes = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit'
        }).formatToParts(fecha);
        const parte = (tipo: string) => partes.find(p => p.type === tipo)?.value || '';
        return `${parte('year')}-${parte('month')}-${parte('day')}`;
    }

    get errorFechaEntregaReal(): string | null {
        const valor = this.fechaEntregaReal;
        if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
            return 'Selecciona una fecha de entrega válida.';
        }
        const fecha = new Date(valor + 'T00:00:00Z');
        if (!Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
            return 'Selecciona una fecha de entrega válida.';
        }
        if (valor > this.fechaMaximaEntregaReal) {
            return 'La fecha de entrega no puede ser futura.';
        }
        if (!this.fechaMinimaEntregaReal) {
            return 'No se pudo verificar la fecha de venta.';
        }
        if (valor < this.fechaMinimaEntregaReal) {
            return 'La fecha de entrega no puede ser anterior a la venta.';
        }
        return null;
    }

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

        const state = this.location.getState() as Record<string, unknown> | null;
        const abrirEntrega = state?.['abrirEntregaRegistro'] === true;
        if (abrirEntrega) {
            this.location.replaceState(this.location.path(true), '', { ...state, abrirEntregaRegistro: false });
        }
        void this.cargar().then(() => {
            if (abrirEntrega && !this.error && this.ventaPagada && this.puedeEntregar) {
                this.abrirConfirmacion();
                this.cdr.markForCheck();
            }
        });

    }


    // ==========================================
    // DESCARGAR PDF DE SEPARACION
    // ==========================================

    async descargarPdf(): Promise<void> {

        if (

            !this.venta ||

            !this.puedeDescargarPdf ||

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
    get esCanalDirecto(): boolean {

        return this.venta?.canal === 'TIKTOK' ||
            this.venta?.canal === 'PAGINA WEB';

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

        return !!this.venta && !this.abonoPorVerificar &&

            this.venta.estado_entrega !== 'CANCELADO' &&

            this.saldo > 0;

    }


    get puedeEntregar(): boolean {

        return !this.abonoPorVerificar && this.venta?.estado_entrega === 'PENDIENTE' &&
            (!this.esCanalDirecto || this.saldo === 0);

    }


    // ==========================================
    // IDENTIFICAR VENTA PAGADA
    // ==========================================

    get ventaPagada(): boolean {

        return !!this.venta &&

            this.saldo === 0;

    }
    get puedeDescargarPdf(): boolean {
        return !!this.venta &&
            this.venta.estado_entrega !== 'CANCELADO' &&
            (this.esSeparacion || this.ventaPagada);
    }


    // ==========================================
    // IDENTIFICAR CIERRE REGISTRADO
    // ==========================================

    get cierreRegistrado(): boolean {

        return !!this.venta?.fecha_cierre &&

            !!this.venta?.metodo_entrega;

    }

    get requiereCierre(): boolean {

        return (

            this.esCanalDirecto &&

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

    get necesitaMetodoEntrega(): boolean {

        return this.esCanalDirecto &&
            this.puedeEntregar &&
            !this.venta?.metodo_entrega;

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

    // ==========================================
    // ABRIR FORMULARIO DE ABONO
    // ==========================================

    abrirAbono(): void {

        if (!this.puedeAbonar || this.busy) return;

        this.error = '';

        this.mensaje = '';

        this.filasSeries = [];
        this.abonoGuardado = false;
        this.abonoPorVerificar = false;
        this.importeGuardado = 0;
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

        if (this.busy || this.abonoPorVerificar) return;

        this.mostrarAbono = false;
        this.abonoGuardado = false;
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
        if (!this.venta || this.busy || !this.mostrarAbono || this.abonoGuardado ||
            this.abonoPorVerificar || !this.puedeAbonar || !this.abonoValido) return;

        this.error = '';
        this.mensaje = '';
        const id = this.venta.id;
        const monto = Math.round(Number(this.abono.monto) * 100) / 100;
        const saldoEsperado = this.saldo;
        this.busy = true;
        try {
            if (this.esCanalDirecto) {
                await this.servicio.registrarAbonoSinEntrega(
                    id, monto, this.abono.medio, this.abono.operacion.trim(), saldoEsperado);
            } else {
                await this.servicio.registrarAbonoConSeries(
                    id, monto, this.abono.medio, this.abono.operacion.trim(), null);
            }
            this.abonoGuardado = true;
            this.importeGuardado = monto;
            this.mensaje = 'Abono registrado correctamente.';
            this.venta = await this.servicio.detalle(id);
        } catch (e) {
            // Si la respuesta o la recarga falla, no permitir un segundo cobro
            // hasta consultar nuevamente el historial persistido.
            this.abonoPorVerificar = true;
            this.error = ((e as { message?: string }).message || 'No fue posible completar la consulta.') +
                ' Actualiza y verifica el historial antes de registrar otro abono.';
        } finally {
            this.busy = false;
            this.cdr.markForCheck();
        }
    }

    async verificarAbono(): Promise<void> {
        if (this.busy || !this.abonoPorVerificar || !this.venta) return;
        this.busy = true;
        try {
            this.venta = await this.servicio.detalle(this.venta.id);
            this.abonoPorVerificar = false;
            this.error = '';
            if (!this.abonoGuardado) {
                // Resultado incierto: no afirmar que el pago se guardó.
                this.mostrarAbono = false;
                this.mensaje = 'Datos actualizados. Revisa el historial de abonos antes de continuar.';
            }
        } catch (e) {
            this.error = (e as { message?: string }).message || 'No fue posible actualizar la venta.';
        } finally {
            this.busy = false;
            this.cdr.markForCheck();
        }
    }


    // ==========================================
    // CONFIRMACION DE ENTREGA
    // ==========================================

    abrirConfirmacion(): void {

        if (!this.puedeEntregar || this.busy) return;

        this.error = '';

        if (!this.prepararFilasSeries()) return;
        this.indiceSerie = 0;
        this.abonoGuardado = false;
        this.mostrarAbono = false;
        this.reiniciarCierre();
        this.fechaEntregaReal = hoyPeru();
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

        if (this.errorFechaEntregaReal) {
            this.error = this.errorFechaEntregaReal;
            return;
        }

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
                await this.servicio.confirmarEntregaPendiente(this.venta.id, series, this.cierre, this.fechaEntregaReal);
            } else {
                await this.servicio.confirmarEntregaConSeries(this.venta.id, series, this.fechaEntregaReal);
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
    abrirCancelacion(): void {

        if (!this.puedeCancelar || this.busy || this.cargando) return;

        this.motivoCancelacion = '';
        this.errorCancelacion = '';
        this.mostrarCancelacion = true;
    }

    cerrarCancelacion(): void {

        if (this.busy) return;

        this.mostrarCancelacion = false;
        this.motivoCancelacion = '';
        this.errorCancelacion = '';
    }

    async confirmarCancelacion(): Promise<void> {

        if (!this.venta ||
            !this.puedeCancelar ||
            !this.mostrarCancelacion ||
            this.busy ||
            !this.motivoCancelacion.trim()) return;

        this.busy = true;
        this.errorCancelacion = '';
        this.mensaje = '';

        try {

            await this.servicio.cancelarVenta(
                this.venta.id,
                this.motivoCancelacion,
                this.abonado
            );

            this.mostrarCancelacion = false;
            this.venta = null;

            await this.cargar();

            this.mensaje = 'Operación cancelada correctamente.';

        } catch (e) {

            this.errorCancelacion =
                (e as { message?: string }).message ||
                'No fue posible cancelar la operación.';

        } finally {

            this.busy = false;
            this.cdr.markForCheck();

        }
    }
}
