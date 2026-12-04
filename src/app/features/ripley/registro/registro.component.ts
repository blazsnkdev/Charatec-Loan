import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { A11yModule } from '@angular/cdk/a11y';
import {
    ProductoManualRipleyInput,
    RegistroManualRipleyInput
} from '../../../core/models/marketplace.model';
import { RipleyService } from '../../../core/services/ripley.service';
import { fechaActualPeru } from '../../../core/models/reporte.model';

@Component({
    selector: 'app-ripley-registro',
    standalone: true,
    imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule,
        MatSelectModule, MatIconModule, MatProgressSpinnerModule, A11yModule],
    templateUrl: './registro.component.html',
    styleUrl: './registro.component.css'
})
export class RegistroRipleyComponent {
    private readonly servicio = inject(RipleyService);
    private readonly router = inject(Router);

    readonly estados = ['Pendiente', 'Enviado', 'Cancelado'];
    readonly hoy = fechaActualPeru();
    guardando = false;
    error = '';
    mensajeExito = '';
    registrado = false;
    popupRegistroVisible = false;
    errorPopup = '';
    pedidoConfirmacion: RegistroManualRipleyInput | null = null;

    pedido: RegistroManualRipleyInput = {
        empresa: 'CHARATEC',
        canal: 'RIPLEY',
        cliente_nombre: '',
        cliente_tipo_documento: 'DNI',
        cliente_documento: '',
        numero_pedido: '',
        fecha_compra: fechaActualPeru(),
        fecha_envio: null,
        estado_marketplace: 'Pendiente',
        observaciones: '',
        productos: [this.productoVacio()]
    };

    get bloqueado(): boolean {
        return this.guardando || this.registrado || this.popupRegistroVisible;
    }


    cambiarTipoDocumento(): void {
        this.pedido.cliente_documento = '';
    }

    normalizarDocumento(valor: string): void {
        this.pedido.cliente_documento = this.pedido.cliente_tipo_documento === 'DNI'
            ? valor.replace(/[^0-9]/g, '').slice(0, 8)
            : valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    }

    private productoVacio(): ProductoManualRipleyInput {
        return { sku: '', articulo: '', cantidad: 1, precio_unitario: null };
    }

    agregarProducto(): void {
        if (this.bloqueado || this.pedido.productos.length >= 100) return;
        this.pedido.productos.push(this.productoVacio());
    }

    eliminarProducto(indice: number): void {
        if (this.bloqueado || this.pedido.productos.length <= 1 ||
            indice < 0 || indice >= this.pedido.productos.length) return;
        this.pedido.productos.splice(indice, 1);
    }

    subtotal(producto: ProductoManualRipleyInput): number | null {
        if (producto.precio_unitario === null) return null;
        const cantidad = Number(producto.cantidad);
        const precio = Number(producto.precio_unitario);
        if (!Number.isFinite(cantidad) || !Number.isFinite(precio) || cantidad < 0 || precio < 0) return 0;
        return Math.round(cantidad * precio * 100) / 100;
    }

    get totalUnidades(): number {
        return this.pedido.productos.reduce((total, p) => total + (Number(p.cantidad) || 0), 0);
    }

    get totalPedido(): number | null {
        if (this.pedido.productos.some(p => p.precio_unitario === null)) return null;
        return this.pedido.productos.reduce((total, p) => total + (this.subtotal(p) ?? 0), 0);
    }

    get unidadesConfirmacion(): number {
        return this.pedidoConfirmacion?.productos.reduce((total, p) => total + p.cantidad, 0) ?? 0;
    }

    get totalConfirmacion(): number | null {
        if (!this.pedidoConfirmacion || this.pedidoConfirmacion.productos.some(p => p.precio_unitario === null)) return null;
        return this.pedidoConfirmacion.productos.reduce((total, p) => total + (this.subtotal(p) ?? 0), 0);
    }

    formatoPrecio(valor: number | null): string {
        if (valor === null) return "Sin importe completo";
        return 'S/ ' + new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2, maximumFractionDigits: 2
        }).format(valor);
    }

    // Validar antes de mostrar la confirmación, además de las reglas del formulario.
    private validarPedido(): string {
        const p = this.pedido;
        if (p.empresa !== 'CHARATEC' || p.canal !== 'RIPLEY') return 'Selecciona una empresa válida.';
        if (!/^[A-Z0-9][A-Z0-9-]{0,99}$/.test(p.numero_pedido.trim().replace(/^#\s*/, '').toUpperCase())) return 'Ingresa un número de pedido válido.';
        if (!p.cliente_nombre.trim() || p.cliente_nombre.trim().length > 200) return 'Ingresa el nombre completo del cliente.';
        if (!['DNI', 'CE'].includes(p.cliente_tipo_documento)) return 'Selecciona el tipo de documento.';
        if (p.cliente_tipo_documento === 'DNI' && !/^\d{8}$/.test(p.cliente_documento)) return 'El DNI debe tener 8 dígitos.';
        if (p.cliente_tipo_documento === 'CE' && !/^[A-Z0-9]{1,20}$/.test(p.cliente_documento)) return 'Ingresa un Carné de Extranjería válido.';
        if (!this.estados.includes(p.estado_marketplace)) return 'Selecciona un estado válido.';
        if (!this.fechaValida(p.fecha_compra) || p.fecha_compra > this.hoy) return 'Revisa la fecha de venta.';
        if (p.fecha_envio && (!this.fechaValida(p.fecha_envio) || p.fecha_envio < p.fecha_compra || p.fecha_envio > this.hoy)) return 'Revisa la fecha real de envío.';
        if (p.estado_marketplace === 'Enviado' && !p.fecha_envio) return 'Ingresa la fecha real de envío.';
        if (p.estado_marketplace === 'Pendiente' && p.fecha_envio) return 'Selecciona Enviado si ya se realizó el despacho.';
        if ((p.observaciones || '').length > 1000) return 'Las observaciones son demasiado extensas.';
        if (p.productos.length < 1 || p.productos.length > 100) return 'Ingresa entre 1 y 100 productos.';
        for (const item of p.productos) {
            const cantidad = Number(item.cantidad);
            const precio = Number(item.precio_unitario);
            if (!item.sku.trim() || item.sku.trim().length > 150 || !item.articulo.trim() || item.articulo.trim().length > 1000)
                return 'Revisa el SKU y completa el artículo de cada producto.';
            if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100)
                return 'La cantidad de cada producto debe ser un entero entre 1 y 100.';
            if (item.precio_unitario !== null && (!Number.isFinite(precio) || precio < 0.01 || precio >= 1e12 || !/^\d{1,12}(\.\d{1,2})?$/.test(String(precio))))
                return 'Ingresa un precio válido con un máximo de dos decimales.';
        }
        if (this.totalUnidades > 500) return 'El pedido no puede superar las 500 unidades.';
        return '';
    }

    // Abrir popup; todavía no se escribe en Supabase.
    registrar(): void {
        if (this.bloqueado) return;
        this.error = this.validarPedido();
        this.mensajeExito = '';
        if (this.error) return;
        this.errorPopup = '';
        this.pedidoConfirmacion = {
            ...this.pedido,
            cliente_nombre: this.pedido.cliente_nombre.trim().replace(/\s+/g, ' ').toUpperCase(),
            cliente_documento: this.pedido.cliente_documento.trim().toUpperCase(),
            numero_pedido: this.pedido.numero_pedido.trim().replace(/^#\s*/, '').toUpperCase(),
            fecha_envio: this.pedido.fecha_envio || null,
            productos: this.pedido.productos.map(p => ({ ...p, sku: p.sku.trim(), articulo: p.articulo.trim(),
                cantidad: Number(p.cantidad), precio_unitario: p.precio_unitario === null ? null : Number(p.precio_unitario) }))
        };
        this.popupRegistroVisible = true;
    }

    cerrarConfirmacion(): void {
        if (this.guardando) return;
        this.popupRegistroVisible = false;
        this.pedidoConfirmacion = null;
        this.errorPopup = '';
    }

    // Solo el botón de confirmación ejecuta el registro.
    async confirmarRegistro(): Promise<void> {
        if (this.guardando || this.registrado || !this.popupRegistroVisible || !this.pedidoConfirmacion) return;
        const pedido = this.pedidoConfirmacion;
        this.guardando = true;
        this.errorPopup = '';
        this.error = '';
        try {
            const cantidad = await this.servicio.registrarManual(pedido);
            this.registrado = true;
            this.mensajeExito = `Pedido ${pedido.numero_pedido} registrado correctamente. ${cantidad} unidades registradas.`;
            this.popupRegistroVisible = false;
            this.pedidoConfirmacion = null;
        } catch (e: unknown) {
            this.errorPopup = typeof e === 'object' && e !== null && 'message' in e
                ? String(e.message) : 'No se pudo registrar el pedido.';
        } finally {
            this.guardando = false;
        }
    }

    private fechaValida(valor: string): boolean {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
        const fecha = new Date(`${valor}T00:00:00Z`);
        return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
    }

    volver(): void {
        if (this.guardando || this.popupRegistroVisible) return;
        void this.router.navigate(['/marketplace/ripley']);
    }
}
