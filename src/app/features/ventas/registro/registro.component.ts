import { Component, inject } from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { MatCheckboxModule } from '@angular/material/checkbox';
import { ProductoAutocompleteComponent } from '../../../shared/component/producto-autocomplete/producto-autocomplete.component';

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
    RESPONSABLES_WEB,
    normalizarSerie,
} from '../../../core/models/venta.model';

import { VentasService } from '../../../core/services/ventas.service';
import { MatIconModule } from '@angular/material/icon';
@Component({

    selector: 'app-registro-venta',

    imports: [
        FormsModule,
        A11yModule,
        RouterLink,
        MatButtonModule,
        MatIconModule,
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
    readonly responsablesWeb = RESPONSABLES_WEB;


    get responsablesDisponibles(): readonly string[] {

        return this.esTikTok
            ? this.responsablesTikTok
            : this.responsablesWeb;

    }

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

    get requiereCierre(): boolean {

        return this.esCanalDirecto &&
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
    mostrarPago = false;
    mostrarErrores = false;

    erroresValidacion: {
        titulo: string;
        errores: string[];
    }[] = [];

    get cantidadErrores(): number {

        return this.erroresValidacion.reduce(
            (total, grupo) => total + grupo.errores.length,
            0
        );

    }

    cerrarErrores(): void {

        this.mostrarErrores = false;

    }
    registroGuardadoId = '';
    registroPorVerificar = false;
    abrirPago(): void {

        if (
            this.busy ||
            this.mostrarPago ||
            this.mostrarErrores ||
            this.registroGuardadoId ||
            this.registroPorVerificar
        ) return;


        this.error = '';

        if (this.usarFechaHoy) {
            this.form.fecha_venta = hoyPeru();
        }

        this.validarFechaEntrega();


        // VALIDAR TODOS LOS CAMPOS

        this.erroresValidacion = this.obtenerErrores(false);


        if (this.erroresValidacion.length > 0) {

            this.mostrarErrores = true;

            return;

        }


        // ABRIR POPUP DE PAGO

        this.mostrarPago = true;

    }
    cerrarPago(): void {
        if (this.busy || this.registroPorVerificar) return;
        if (this.registroGuardadoId) { void this.irDetalle(false); return; }
        this.mostrarPago = false;
        this.error = '';
    }

    async irDetalle(entregar: boolean): Promise<void> {
        if (this.busy || !this.registroGuardadoId) return;
        this.busy = true;
        this.error = '';
        try {
            const ok = await this.router.navigate(['/ventas', this.registroGuardadoId], {
                state: { abrirEntregaRegistro: entregar && !this.esSeparacion }
            });
            if (!ok) this.error = 'La operación ya fue guardada. No fue posible abrir el detalle.';
        } catch (e) {
            this.error = 'La operación ya fue guardada. No fue posible abrir el detalle.';
        } finally { this.busy = false; }
    }


    error = '';

    usarFechaHoy = true;

plazoEntrega: 'HOY' | 'MANANA' | 'SEMANA' | null = null;

    hoy = hoyPeru();

    soles = soles;

    importeItem = importeItem;


    // ==========================================
    // FORMULARIO
    // ==========================================

    form: VentaInput = {

        canal: 'TIKTOK',

        tipo: 'VENTA',

        responsable: 'YONI',

        numero_orden: '',
        canal_whatsapp: 'CHARATEC - 964142745',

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
    get esCanalDirecto(): boolean {

        return this.form.canal === 'TIKTOK' ||
            this.form.canal === 'PAGINA WEB';

    }


    get esSeparacion(): boolean {

        return this.esCanalDirecto &&
            this.form.tipo === 'SEPARACION';

    }


    // ==========================================
    // CAMBIO DE CANAL
    // ==========================================
    cambiarCanal(canal: CanalVenta): void {

        if (this.busy) return;

        if (
            canal !== 'TIKTOK' &&
            canal !== 'PAGINA WEB'
        ) return;

        this.form.canal = canal;

        this.form.numero_orden = '';

this.form.canal_whatsapp = 'CHARATEC - 964142745';

        this.form.monto_separacion = 0;

        this.form.numero_operacion = '';

        this.form.tipo = 'VENTA';

        this.form.responsable = 'YONI';

        this.reiniciarCierre();

    }


    // ==========================================
    // CAMBIO DE TIPO DE OPERACION
    // ==========================================
    cambiarTipo(tipo: TipoVenta): void {

        if (this.busy) return;

        this.form.tipo = this.esCanalDirecto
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

cambiarPlazoEntrega(
    plazo: 'HOY' | 'MANANA' | 'SEMANA',
    marcado: boolean
): void {

    this.plazoEntrega = marcado ? plazo : null;

    this.validarFechaEntrega();
}

validarFechaEntrega(): void {

    if (this.plazoEntrega !== null) {

        const fecha = this.form.fecha_venta;
        const limite = new Date(`${fecha}T00:00:00Z`);

        if (!fecha || !Number.isFinite(limite.getTime())) {
            this.form.fecha_entrega = '';
            return;
        }

        const dias =
            this.plazoEntrega === 'HOY' ? 0 :
            this.plazoEntrega === 'MANANA' ? 1 : 7;

        limite.setUTCDate(limite.getUTCDate() + dias);

        this.form.fecha_entrega = limite.toISOString().slice(0, 10);

        return;
    }

    if (
        this.form.fecha_entrega &&
        this.form.fecha_entrega < this.form.fecha_venta
    ) {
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

    limpiarCelular(valor: string): void {

        this.form.celular = valor
            .replace(/\D/g, '')
            .slice(0, 9);

    }


    private obtenerErrores(incluirPago = true): {
        titulo: string;
        errores: string[];
    }[] {

        const f = this.form;

        const comerciales: string[] = [];
        const cliente: string[] = [];
        const productos: string[] = [];
        const pago: string[] = [];


        // ==========================================
        // DATOS COMERCIALES
        // ==========================================

        if (!this.esCanalDirecto) {
            comerciales.push('Selecciona el canal de venta.');
        }

        if (!['VENTA', 'SEPARACION'].includes(f.tipo)) {
            comerciales.push('Selecciona el tipo de operación.');
        }

        if (!f.responsable) {
            comerciales.push('Selecciona el responsable de venta.');
        }

        if (this.esCanalDirecto && !f.canal_whatsapp) {
            comerciales.push('Selecciona el canal de WhatsApp.');
        }

        if (!f.fecha_venta || f.fecha_venta > hoyPeru()) {
            comerciales.push('Ingresa una fecha de venta válida.');
        }

        if (!f.fecha_entrega) {

            comerciales.push('Ingresa la fecha límite de entrega.');

        } else if (f.fecha_entrega < f.fecha_venta) {

            comerciales.push(
                'La fecha de entrega no puede ser anterior a la venta.'
            );

        }


        // ==========================================
        // DATOS DEL CLIENTE
        // ==========================================

        if (!this.esRuc) {

            if (f.nombres.trim().length < 2) {
                cliente.push('Ingresa los nombres completos.');
            }

            if (f.apellidos.trim().length < 2) {
                cliente.push('Ingresa los apellidos completos.');
            }

        }

        if (!this.documentoValido) {

            cliente.push(
                this.esRuc
                    ? 'Ingresa un RUC válido de 11 dígitos.'
                    : 'Ingresa un documento válido de 8 dígitos.'
            );

        }

        if (f.celular && !/^9\d{8}$/.test(f.celular)) {

            cliente.push(
                'El celular debe tener 9 dígitos y comenzar con 9.'
            );

        }

        if (
            f.correo &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)
        ) {

            cliente.push('Ingresa un correo electrónico válido.');

        }


        // ==========================================
        // PRODUCTOS
        // ==========================================

        if (!f.items.length) {
            productos.push('Agrega al menos un producto.');
        }

        f.items.forEach((item, index) => {

            const numero = index + 1;

            if (item.nombre.trim().length < 2) {

                productos.push(
                    `Producto ${numero}: ingresa la descripción.`
                );

            }

            if (
                !Number.isInteger(item.cantidad) ||
                item.cantidad < 1 ||
                item.cantidad > 100
            ) {

                productos.push(
                    `Producto ${numero}: cantidad inválida.`
                );

            }

            if (
                !Number.isFinite(item.precio) ||
                item.precio <= 0 ||
                item.precio > 1000000
            ) {

                productos.push(
                    `Producto ${numero}: ingresa un precio válido.`
                );

            }

        });


        if (incluirPago) {

            if (!this.separacionValida) {

                pago.push(
                    'El monto de separación debe ser mayor a cero y menor al total.'
                );

            }

            if (!this.cierreValido) {

                pago.push(
                    'Completa correctamente los datos de cierre de venta.'
                );

            }

        }


        return [

            {
                titulo: '01 / Datos comerciales',
                errores: comerciales
            },

            {
                titulo: '02 / Datos del cliente',
                errores: cliente
            },

            {
                titulo: '03 / Productos',
                errores: productos
            },

            {
                titulo: '04 / Datos del pago',
                errores: pago
            }

        ].filter(grupo => grupo.errores.length > 0);

    }


    private validar(incluirPago = true): string | null {

        const grupos = this.obtenerErrores(incluirPago);

        return grupos[0]?.errores[0] ?? null;

    }


    async guardar(): Promise<void> {

        if (this.busy || !this.mostrarPago || this.registroGuardadoId || this.registroPorVerificar) return;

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

                numero_orden: '',

                canal_whatsapp: f.canal_whatsapp,

                responsable: f.responsable,

                monto_separacion: this.esSeparacion
                    ? this.montoSeparado
                    : 0,

                numero_operacion: this.esSeparacion || this.requiereCierre
                    ? f.numero_operacion.trim()
                    : '',

                entregar_ahora: false,
                metodo_entrega: '',
                agencia_envio: '',
                agencia_otra: '',
                observaciones_cierre: '',
                series: [],

                items: f.items.map(i => ({

                    nombre: i.nombre.trim().toUpperCase(),

                    cantidad: i.cantidad,

                    precio: Math.round(i.precio * 100) / 100

                }))

            };

            const id = await this.servicio.crear(datos);

            if (!id) throw new Error('No se recibió el identificador del registro.');
            this.registroGuardadoId = id;

        } catch (e) {

            const err = e as { message?: string; code?: string };
            // Solo habilitar un reintento directo cuando PostgreSQL confirmó el rechazo.
            const rechazoConfirmado = /^(P0001|22[A-Z0-9]{3}|23[A-Z0-9]{3}|42501)$/.test(err.code || '');
            this.registroPorVerificar = !rechazoConfirmado;
            this.error = (err.message || 'No fue posible registrar la venta.') +
                (this.registroPorVerificar ? ' Verifica el listado antes de volver a registrar.' : '');

        } finally {

            this.busy = false;

        }

    }

}
