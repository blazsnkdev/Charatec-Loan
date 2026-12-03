import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { A11yModule } from '@angular/cdk/a11y';
import {
    EMPRESAS_MARKETPLACE,
    EmpresaMarketplace,
    ProductoManualMarketplaceInput,
    RegistroManualMarketplaceInput
} from '../../../core/models/marketplace.model';
import { MarketplaceService } from '../../../core/services/marketplace.service';
import { fechaActualPeru } from '../../../core/models/reporte.model';

@Component({
    selector: 'app-marketplace-registro',
    standalone: true,
    imports: [FormsModule, MatButtonModule, MatFormFieldModule, MatInputModule,
        MatSelectModule, MatIconModule, MatProgressSpinnerModule, A11yModule],
    templateUrl: './registro.component.html',
    styleUrl: './registro.component.css'
})
export class RegistroMarketplaceComponent {
    private readonly servicio = inject(MarketplaceService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    readonly empresas = EMPRESAS_MARKETPLACE;
    readonly estados = ['Pendiente', 'Enviado', 'Entregado', 'Cancelado'];
    guardando = false;
    error = '';
    mensajeExito = '';
    registrado = false;
    popupRegistroVisible = false;
    errorPopup = '';
    pedidoConfirmacion: RegistroManualMarketplaceInput | null = null;

    pedido: RegistroManualMarketplaceInput = {
        empresa: this.empresaInicial(),
        numero_pedido: '',
        fecha_compra: fechaActualPeru(),
        tiempo_envio_prometido: fechaActualPeru(),
        estado_marketplace: 'Pendiente',
        observaciones: '',
        productos: [this.productoVacio()]
    };

    get bloqueado(): boolean {
        return this.guardando || this.registrado || this.popupRegistroVisible;
    }

    private empresaInicial(): EmpresaMarketplace {
        const empresa = this.route.snapshot.queryParamMap.get('empresa');
        return empresa === 'CORPORACION CHARATEC' ? 'CORPORACION CHARATEC' : 'CHARATEC';
    }

    private productoVacio(): ProductoManualMarketplaceInput {
        return { sku: '', articulo: '', cantidad: 1, precio_unitario: 0 };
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

    subtotal(producto: ProductoManualMarketplaceInput): number {
        const cantidad = Number(producto.cantidad);
        const precio = Number(producto.precio_unitario);
        if (!Number.isFinite(cantidad) || !Number.isFinite(precio) || cantidad < 0 || precio < 0) return 0;
        return Math.round(cantidad * precio * 100) / 100;
    }

    get totalUnidades(): number {
        return this.pedido.productos.reduce((total, p) => total + (Number(p.cantidad) || 0), 0);
    }

    get totalPedido(): number {
        return this.pedido.productos.reduce((total, p) => total + this.subtotal(p), 0);
    }

    get unidadesConfirmacion(): number {
        return this.pedidoConfirmacion?.productos.reduce((total, p) => total + p.cantidad, 0) ?? 0;
    }

    get totalConfirmacion(): number {
        return this.pedidoConfirmacion?.productos.reduce((total, p) => total + this.subtotal(p), 0) ?? 0;
    }

    formatoPrecio(valor: number): string {
        return 'S/ ' + new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2, maximumFractionDigits: 2
        }).format(valor);
    }

    // Validar antes de mostrar la confirmación, además de las reglas del formulario.
    private validarPedido(): string {
        const p = this.pedido;
        if (!this.empresas.includes(p.empresa)) return 'Selecciona una empresa válida.';
        if (!p.numero_pedido.trim() || p.numero_pedido.trim().length > 100) return 'Ingresa un número de pedido válido.';
        if (!this.estados.includes(p.estado_marketplace)) return 'Selecciona un estado válido.';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(p.fecha_compra) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(p.tiempo_envio_prometido) ||
            p.tiempo_envio_prometido < p.fecha_compra) return 'Revisa las fechas de compra y despacho.';
        if ((p.observaciones || '').length > 1000) return 'Las observaciones son demasiado extensas.';
        if (p.productos.length < 1 || p.productos.length > 100) return 'Ingresa entre 1 y 100 productos.';
        for (const item of p.productos) {
            const cantidad = Number(item.cantidad);
            const precio = Number(item.precio_unitario);
            if (!item.sku.trim() || item.sku.trim().length > 150 || !item.articulo.trim() || item.articulo.trim().length > 1000)
                return 'Completa el SKU y artículo de cada producto.';
            if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100)
                return 'La cantidad de cada producto debe ser un entero entre 1 y 100.';
            if (!Number.isFinite(precio) || precio < 0.01 || precio >= 1e12 || Math.abs(precio - Math.round(precio * 100) / 100) > 1e-9)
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
            numero_pedido: this.pedido.numero_pedido.trim(),
            productos: this.pedido.productos.map(p => ({ ...p, sku: p.sku.trim(), articulo: p.articulo.trim(),
                cantidad: Number(p.cantidad), precio_unitario: Number(p.precio_unitario) }))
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

    volver(): void {
        if (this.guardando || this.popupRegistroVisible) return;
        void this.router.navigate(['/marketplace/seller'], { queryParams: { empresa: this.pedido.empresa } });
    }
}
