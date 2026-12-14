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

import {
    CANALES_VENTA,
    EMPRESAS_VENTA,
    RESPONSABLES_TIKTOK,
    TIPOS_DOCUMENTO,
    MEDIOS_PAGO,
    CanalVenta,
    TipoVenta,
    VentaInput,
    VentaItem,
    importeItem,
    totalVenta,
    soles,
    hoyPeru,
    METODOS_ENTREGA,
    AGENCIAS_ENVIO,
    MetodoEntrega,
    AgenciaEnvio,
    CierreVentaInput,
    NuevaVentaSerieInput,
    normalizarSerie,
} from '../../../core/models/venta.model';

import { VentasService } from '../../../core/services/ventas.service';
@Component({

    selector: 'app-registro-venta',

    imports: [
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatCheckboxModule,
        ProductoAutocompleteComponent
    ],

    templateUrl: './registro.component.html',

    styleUrl: './registro.component.css'

})
export class RegistroComponent {

    // ==========================================
    // CONFIGURACION DE SELECTORES
    // ==========================================

    readonly canales = CANALES_VENTA.filter(
        canal => canal === 'TIKTOK' || canal === 'PAGINA WEB'
    );

    readonly empresas = EMPRESAS_VENTA;

    readonly responsablesTikTok = RESPONSABLES_TIKTOK;

    readonly documentos = TIPOS_DOCUMENTO;

    readonly mediosPago = MEDIOS_PAGO.filter(
        medio => medio !== 'MARKETPLACE'
    );

    // ==========================================
    // CONFIGURACION DE CIERRE DE VENTA
    // ==========================================

    readonly metodosEntrega = METODOS_ENTREGA;

    readonly agenciasEnvio = AGENCIAS_ENVIO;

    cierre: CierreVentaInput = {

        metodo_entrega: '',

        agencia_envio: '',

        agencia_otra: '',

        observaciones_cierre: ''

    };

    private seriesPorProducto = new Map<VentaItem, string[]>();
    entregarAhora = false;

    get requiereEntrega(): boolean {
        return this.requiereCierre && this.entregarAhora;
    }

    cambiarEntregaAhora(valor: boolean): void {
        if (this.busy) return;
        this.reiniciarCierre();
        this.entregarAhora = valor;
    }

    get filasSeries(): { item: VentaItem; posicion: number; unidad: number; serie: string }[] {
        return this.form.items.flatMap((item, indice) =>
            Array.from({ length: item.cantidad }, (_, i) => ({
                item, posicion: indice + 1, unidad: i + 1,
                serie: this.seriesPorProducto.get(item)?.[i] || ''
            }))
        );
    }

    cambiarNombreProducto(item: VentaItem, valor: string): void {
        if (this.busy) return;
        if (item.nombre.trim().toUpperCase() !== valor.trim().toUpperCase()) {
            this.seriesPorProducto.delete(item);
        }
        item.nombre = valor;
    }

    cambiarSerie(item: VentaItem, unidad: number, valor: string): void {
        if (this.busy) return;
        const series = this.seriesPorProducto.get(item) || [];
        series[unidad - 1] = valor.toUpperCase().slice(0, 100);
        this.seriesPorProducto.set(item, series);
    }

    get seriesIngresadas(): number {
        return this.filasSeries.filter(f => normalizarSerie(f.serie)).length;
    }

    get errorSeries(): string {
        const series = this.filasSeries.map(f => normalizarSerie(f.serie));
        if (series.some(s => s.length > 100)) return 'Una serie supera los 100 caracteres.';
        const completas = series.filter(Boolean);
        if (new Set(completas).size !== completas.length) return 'Existen números de serie repetidos.';
        if (!series.length || completas.length !== series.length) return 'Completa el número de serie de cada equipo.';
        return '';
    }

    private obtenerSeries(): NuevaVentaSerieInput[] {
        return this.filasSeries.map(f => ({
            posicion: f.posicion, unidad: f.unidad, serie: normalizarSerie(f.serie)
        }));
    }

    get requiereCierre(): boolean {

        return this.esTikTok &&
            this.form.tipo === 'VENTA';

    }

    get montoPagado(): number {

        return this.requiereCierre
            ? this.total
            : this.montoSeparado;

    }

    cambiarMetodoEntrega(metodo: MetodoEntrega | ''): void {

        this.cierre.metodo_entrega = metodo;

        this.cierre.agencia_envio = '';

        this.cierre.agencia_otra = '';

    }

    cambiarAgenciaEnvio(agencia: AgenciaEnvio | ''): void {

        this.cierre.agencia_envio = agencia;

        this.cierre.agencia_otra = '';

    }
    private reiniciarCierre(): void {
        this.entregarAhora = false;

        this.seriesPorProducto.clear();

        this.cierre = {

            metodo_entrega: '',

            agencia_envio: '',

            agencia_otra: '',

            observaciones_cierre: ''

        };

    }
    get cierreValido(): boolean {

        if (!this.requiereEntrega) return true;

        if (!this.cierre.metodo_entrega) return false;

        if (this.cierre.metodo_entrega === 'AGENCIA') {

            if (!this.cierre.agencia_envio) return false;

            if (this.cierre.agencia_envio === 'OTROS' &&
                !this.cierre.agencia_otra.trim()) {

                return false;

            }

        }

        return this.cierre.agencia_otra.trim().length <= 150 &&
            !this.errorSeries;

    }
    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio = inject(VentasService);

    private readonly router = inject(Router);


    // ==========================================
    // ESTADOS
    // ==========================================

    busy = false;

    error = '';

    usarFechaHoy = true;

    plazoUnaSemana = false;

    hoy = hoyPeru();

    soles = soles;

    importeItem = importeItem;


    // ==========================================
    // FORMULARIO
    // ==========================================

    form: VentaInput = {

        canal: 'TIKTOK',

        tipo: 'VENTA',

        responsable: 'YONNIE',

        numero_orden: '',

        canal_whatsapp: '',

        nombres: '',

        apellidos: '',

        tipo_documento: 'DNI',

        documento: '',

        celular: '',

        correo: '',

        fecha_venta: this.hoy,

        fecha_entrega: '',

        items: [this.nuevoProducto()],

        monto_separacion: 0,

        medio_pago: 'TRANSFERENCIA',

        numero_operacion: '',

        observaciones: ''

    };


    // ==========================================
    // IDENTIFICAR CANAL TIKTOK
    // ==========================================

    get esTikTok(): boolean {

        return this.form.canal === 'TIKTOK';

    }


    get esSeparacion(): boolean {

        return this.esTikTok &&
            this.form.tipo === 'SEPARACION';

    }


    // ==========================================
    // CAMBIO DE CANAL
    // ==========================================

    cambiarCanal(canal: CanalVenta): void {

        if (canal === 'SAGA FALABELLA') return;

        this.form.canal = canal;

        this.form.numero_orden = '';

        this.form.canal_whatsapp = '';

        this.form.monto_separacion = 0;

        this.form.numero_operacion = '';

        this.form.tipo = 'VENTA';

        this.reiniciarCierre();

        if (canal === 'TIKTOK') {

            this.form.responsable = 'YONNIE';

        } else {

            this.form.responsable = '';

        }

    }


    // ==========================================
    // CAMBIO DE TIPO DE OPERACION
    // ==========================================

    cambiarTipo(tipo: TipoVenta): void {

        this.form.tipo = this.esTikTok
            ? tipo
            : 'VENTA';

        this.reiniciarCierre();

        if (!this.esSeparacion) {

            this.form.monto_separacion = 0;

            this.form.numero_operacion = '';

        }

    }


    // ==========================================
    // CONTROL DE FECHAS
    // ==========================================

    cambiarFechaHoy(valor: boolean): void {

        this.usarFechaHoy = valor;

        if (valor) {

            this.hoy = hoyPeru();

            this.form.fecha_venta = this.hoy;

        }

        this.validarFechaEntrega();

    }


    cambiarFechaVenta(valor: string): void {
        this.form.fecha_venta = valor;
        this.validarFechaEntrega();
    }

    cambiarPlazoUnaSemana(valor: boolean): void {
        this.plazoUnaSemana = valor;
        this.validarFechaEntrega();
    }

    validarFechaEntrega(): void {
        if (this.plazoUnaSemana) {
            const fecha = this.form.fecha_venta;
            const limite = new Date(`${fecha}T00:00:00Z`);

            if (!fecha || !Number.isFinite(limite.getTime())) {
                this.form.fecha_entrega = '';
                return;
            }

            limite.setUTCDate(limite.getUTCDate() + 7);
            this.form.fecha_entrega = limite.toISOString().slice(0, 10);
            return;
        }

        if (this.form.fecha_entrega &&
            this.form.fecha_entrega < this.form.fecha_venta) {
            this.form.fecha_entrega = '';
        }
    }


    // ==========================================
    // NUEVO PRODUCTO
    // ==========================================

    nuevoProducto(): VentaItem {

        return {

            nombre: '',

            cantidad: 1,

            precio: 0

        };

    }


    agregarProducto(): void {

        if (this.form.items.length < 50) {

            this.form.items.push(
                this.nuevoProducto()
            );

        }

    }


    eliminarProducto(index: number): void {

        if (this.form.items.length > 1) {

            this.seriesPorProducto.delete(this.form.items[index]);
            this.form.items.splice(index, 1);

        }

    }


    cambiarCantidad(
        item: VentaItem,
        valor: number
    ): void {

        item.cantidad = Math.min(

            100,

            Math.max(
                1,
                Math.floor(Number(valor) || 1)
            )

        );

        const series = this.seriesPorProducto.get(item);
        if (series && series.length > item.cantidad) series.length = item.cantidad;

    }


    // ==========================================
    // CALCULOS COMERCIALES
    // ==========================================

    get total(): number {

        return totalVenta(this.form.items);

    }


    get unidades(): number {

        return this.form.items.reduce(
            (suma, item) => suma + item.cantidad,
            0
        );

    }


    get montoSeparado(): number {

        if (!this.esSeparacion) return 0;

        return Math.round(
            Number(this.form.monto_separacion || 0) * 100
        ) / 100;

    }


    get saldo(): number {

        return Math.max(

            0,

            Math.round(
                (this.total - this.montoPagado) * 100
            ) / 100

        );

    }


    get separacionValida(): boolean {

        if (!this.esSeparacion) return true;

        return Number.isFinite(this.montoSeparado) &&
            this.montoSeparado > 0 &&
            this.montoSeparado < this.total;

    }


    // ==========================================
    // VALIDAR DOCUMENTO
    // ==========================================

    cambiarTipoDocumento(): void {

        this.form.documento = '';

    }


    limpiarDocumento(valor: string): void {

        const maximo = this.form.tipo_documento === 'RUC'
            ? 11
            : 8;

        this.form.documento = (valor || '')
            .replace(/\D/g, '')
            .slice(0, maximo);

    }


    get documentoValido(): boolean {

        const valor = this.form.documento.trim();

        if (this.form.tipo_documento === 'RUC') {

            return /^\d{11}$/.test(valor);

        }

        return /^\d{8}$/.test(valor);

    }
    get esRuc(): boolean {

        return this.form.tipo_documento === 'RUC';

    }

    // ==========================================
    // VALIDAR CELULAR
    // ==========================================

    limpiarCelular(valor: string): void {

        this.form.celular = valor
            .replace(/\D/g, '')
            .slice(0, 9);

    }


    // ==========================================
    // VALIDAR FORMULARIO
    // ==========================================

    private validar(): string | null {

        const f = this.form;

        if (!f.responsable) {

            return 'Selecciona el responsable de venta.';

        }

        if (this.esTikTok && !f.canal_whatsapp) {

            return 'Selecciona el canal de WhatsApp.';

        }

        if (!this.esTikTok && !f.numero_orden.trim()) {

            return 'Ingresa el número de orden.';

        }

        if (!this.esRuc) {

            if (
                f.nombres.trim().length < 2 ||
                f.apellidos.trim().length < 2
            ) {

                return 'Completa los nombres y apellidos del cliente.';

            }

        }

        if (!this.documentoValido) {

            return 'Ingresa un documento válido.';

        }

        if (
            f.celular &&
            !/^9\d{8}$/.test(f.celular)
        ) {

            return 'El celular debe tener 9 dígitos y comenzar con 9.';

        }

        if (
            f.correo &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)
        ) {

            return 'Ingresa un correo electrónico válido.';

        }

        if (
            !f.fecha_venta ||
            f.fecha_venta > hoyPeru()
        ) {

            return 'Selecciona una fecha de venta válida.';

        }

        if (
            !f.fecha_entrega ||
            f.fecha_entrega < f.fecha_venta
        ) {

            return 'La fecha de entrega no puede ser anterior a la venta.';

        }

        if (
            !f.items.length ||
            f.items.some(i =>

                i.nombre.trim().length < 2 ||

                !Number.isInteger(i.cantidad) ||

                i.cantidad < 1 ||

                i.cantidad > 100 ||

                !Number.isFinite(i.precio) ||

                i.precio <= 0 ||

                i.precio > 1000000

            )
        ) {

            return 'Completa correctamente los productos, cantidades y precios.';

        }

        if (!this.separacionValida) {

            return 'El monto de separación debe ser mayor a cero y menor al total.';

        }
        if (!this.cierreValido) {

            return 'Completa correctamente los datos de cierre de venta.';

        }
        return null;

    }


    // ==========================================
    // GUARDAR VENTA
    // ==========================================

    async guardar(): Promise<void> {

        if (this.busy) return;

        this.error = '';

        if (this.usarFechaHoy) {

            this.form.fecha_venta = hoyPeru();

        }

        this.validarFechaEntrega();

        const mensaje = this.validar();

        if (mensaje) {

            this.error = mensaje;

            return;

        }

        this.busy = true;

        try {

            const f = this.form;

            const datos: VentaInput = {

                ...f,

                nombres: f.nombres.trim().toUpperCase(),

                apellidos: this.esRuc
                    ? ''
                    : f.apellidos.trim().toUpperCase(),

                documento: f.documento.trim().toUpperCase(),

                correo: f.correo.trim(),

                celular: f.celular.trim(),

                numero_orden: this.esTikTok
                    ? ''
                    : f.numero_orden.trim(),

                canal_whatsapp: this.esTikTok
                    ? f.canal_whatsapp
                    : '',

                responsable: this.esTikTok
                    ? 'YONNIE'
                    : f.responsable,

                monto_separacion: this.esSeparacion
                    ? this.montoSeparado
                    : 0,

                numero_operacion: this.esSeparacion || this.requiereCierre
                    ? f.numero_operacion.trim()
                    : '',

                entregar_ahora: this.requiereEntrega,

                metodo_entrega: this.requiereEntrega
                    ? this.cierre.metodo_entrega
                    : '',

                agencia_envio: this.requiereEntrega &&
                    this.cierre.metodo_entrega === 'AGENCIA'
                    ? this.cierre.agencia_envio
                    : '',

                agencia_otra: this.requiereEntrega &&
                    this.cierre.metodo_entrega === 'AGENCIA' &&
                    this.cierre.agencia_envio === 'OTROS'
                    ? this.cierre.agencia_otra.trim()
                    : '',

                observaciones_cierre: '',

                series: this.requiereEntrega ? this.obtenerSeries() : [],

                items: f.items.map(i => ({

                    nombre: i.nombre.trim().toUpperCase(),

                    cantidad: i.cantidad,

                    precio: Math.round(i.precio * 100) / 100

                }))

            };

            const id = await this.servicio.crear(datos);

            await this.router.navigate([
                '/ventas',
                id
            ]);

        } catch (e) {

            const err = e as { message?: string };

            this.error = err.message ||
                'No fue posible registrar la venta.';

        } finally {

            this.busy = false;

        }

    }

}
