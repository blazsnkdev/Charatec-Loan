import { Router } from '@angular/router';
import {
    Component,
    inject,
    OnInit
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import {
    ESTADOS_MARKETPLACE,
    FiltrosRipley,
    PedidoMarketplace,
    normalizarSerie,
    serieValida,
    filtrosInicialesRipley
} from '../../../core/models/marketplace.model';
import {
    MESES,
    fechaActualPeru
} from '../../../core/models/reporte.model';
import {
    RipleyService
} from '../../../core/services/ripley.service';


@Component({

    selector: 'app-ripley-listado',
    standalone: true,
    imports: [
        FormsModule,
        A11yModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatIconModule,
        MatProgressSpinnerModule
    ],
    templateUrl: './listado.component.html',
    styleUrl: './listado.component.css'
})

export class ListadoRipleyComponent implements OnInit {


    private readonly servicio = inject(RipleyService);
    private readonly router = inject(Router);

    readonly empresas = ['CHARATEC'] as const;

    readonly estados = ESTADOS_MARKETPLACE;

    readonly limites = [10, 15, 25, 50, 100];

    readonly tiposFecha = [

        {
            valor: 'COMPRA',
            nombre: 'FECHA DE COMPRA'
        },

        {
            valor: 'ENVIO',
            nombre: 'FECHA DE ENVÍO'
        },

        {
            valor: 'ENTREGA',
            nombre: 'FECHA DE ENTREGA'
        },

        {
            valor: 'FACTURACION',
            nombre: 'FECHA DE FACTURACIÓN'
        }

    ] as const;


    readonly periodos = [

        {
            valor: 'TODOS',
            nombre: 'TODAS LAS FECHAS'
        },

        {
            valor: 'HOY',
            nombre: 'HOY'
        },

        {
            valor: 'MES',
            nombre: 'ESTE MES'
        },

        {
            valor: 'MES_ESPECIFICO',
            nombre: 'MES ESPECÍFICO'
        },

        {
            valor: 'ANIO',
            nombre: 'ESTE AÑO'
        },

        {
            valor: 'PERSONALIZADO',
            nombre: 'RANGO DE FECHAS'
        }

    ] as const;


    readonly meses = MESES;


    readonly anios = Array.from(

        { length: 10 },

        (_, i) =>
            Number(fechaActualPeru().slice(0, 4)) - i

    );


    filtros: FiltrosRipley =
        filtrosInicialesRipley();


    registros: PedidoMarketplace[] = [];
    seriesIngresadas: Record<string, string> = {};

    entregandoId: string | null = null;

    entregaPendiente: { pedido: PedidoMarketplace; serie: string } | null = null;
    errorEntrega = '';

    cerrarConfirmacionEntrega(): void {
        if (this.entregandoId !== null) return;
        this.entregaPendiente = null;
        this.errorEntrega = '';
    }


    mensajeExito = '';
    facturando = false;
    facturacionPendiente: { empresa: string; pedidos: PedidoMarketplace[] } | null = null;
    errorFacturacion = '';


    eliminando = false;

    popupEliminarVisible = false;

    motivoEliminacion = '';

    errorEliminacion = '';

    empresaEliminacion = '';

    idsEliminar: string[] = [];
    seleccionados = new Set<string>();
    cargando = false;

    error = '';

    private consultaActual = 0;

    pagina = 0;

    limite = 10;

    totalRegistros = 0;

    ngOnInit(): void {
        void this.cargar();
    }

    puedeEntregar(item: PedidoMarketplace): boolean {

        const estadoMarketplace =
            (item.estado_marketplace || '')
                .trim()
                .toLowerCase();

        return (
            !item.eliminado &&
            item.canal === 'RIPLEY' && item.empresa === this.filtros.empresa &&
            (
                item.estado === 'PENDIENTE' ||
                item.estado === 'ENVIADO'
            )

            && item.cantidad === 1

            && ![
                'cancelado',
                'cancelados',
                'cancelled',
                'canceled'
            ].includes(estadoMarketplace)

        );

    }



    serieIngresadaValida(id: string): boolean {

        return serieValida(

            this.seriesIngresadas[id] || ''

        );

    }

    confirmarEntrega(
        item: PedidoMarketplace
    ): void {

        if (this.ocupado) return;


        if (!this.puedeEntregar(item)) {

            this.error =
                'Este pedido no permite registrar una entrega.';

            return;

        }


        if (item.empresa !== this.filtros.empresa) {

            this.error =
                'El pedido no pertenece a la empresa seleccionada.';

            return;

        }


        const serie = normalizarSerie(

            this.seriesIngresadas[item.id] || ''

        );


        if (!serieValida(serie)) {

            this.error =
                'Ingresa un número de serie válido.';

            return;

        }


        this.error = '';
        this.mensajeExito = '';
        this.errorEntrega = '';
        this.entregaPendiente = { pedido: { ...item }, serie };
    }

    async ejecutarEntregaConfirmada(): Promise<void> {
        const pendiente = this.entregaPendiente;
        if (!pendiente || this.entregandoId !== null || this.cargando ||
            this.facturando || this.eliminando || this.popupEliminarVisible) return;

        const item = this.registros.find(r => r.id === pendiente.pedido.id);
        const serie = pendiente.serie;
        if (!item || !this.puedeEntregar(item) ||
            item.empresa !== pendiente.pedido.empresa || !serieValida(serie)) {
            this.errorEntrega = 'El pedido ya no permite esta entrega. Cancela y actualiza el listado.';
            return;
        }

        // CONFIGURAR OPERACION
        this.entregandoId = item.id;

        this.error = '';
        this.errorEntrega = '';

        this.mensajeExito = '';


        try {


            // GUARDAR EN SUPABASE

            const actualizado =
                await this.servicio.registrarEntrega(

                    item.empresa,

                    {

                        id: item.id,

                        serie

                    }

                );


            // ACTUALIZAR REGISTRO LOCAL

            this.registros = this.registros.map(

                registro =>

                    registro.id === actualizado.id

                        ? actualizado

                        : registro

            );


            // LIMPIAR SERIE TEMPORAL

            delete this.seriesIngresadas[item.id];


            // MENSAJE DE CONFIRMACION

            this.mensajeExito =

                `Pedido ${item.numero_pedido} ` +

                `entregado correctamente. Serie: ${serie}`;


            // MOSTRAR TODOS LOS ESTADOS

            this.filtros.estado = 'TODOS';

            this.pagina = 0;


            this.entregaPendiente = null;

            // ACTUALIZAR LISTADO

            await this.cargar();


        } catch (e) {


            this.errorEntrega = this.obtenerError(e);


        } finally {


            this.entregandoId = null;


        }

    }


    async cargar(): Promise<void> {

        this.seleccionados.clear();
        const consulta = ++this.consultaActual;

        const filtros = { ...this.filtros };

        const pagina = this.pagina;

        const limite = this.limite;


        this.cargando = true;

        this.error = '';


        try {

const resultado = await this.servicio.listarFiltrado(

    filtros,

    pagina,

    limite

);


            if (consulta !== this.consultaActual) return;


            if (resultado.registros.some(item => item.canal !== 'RIPLEY' || item.empresa !== 'CHARATEC')) {
                throw new Error('La consulta devolvió registros de otra plataforma.');
            }
            this.registros = resultado.registros;

            this.totalRegistros = resultado.total;


        } catch (e) {

            if (consulta !== this.consultaActual) return;


            this.error =
                this.obtenerError(e);


            this.registros = [];

            this.totalRegistros = 0;


        } finally {

            if (consulta === this.consultaActual) {

                this.cargando = false;

            }

        }

    }


aplicarFiltros(): void {

    if (this.ocupado) return;

    if (this.filtros.periodo === 'PERSONALIZADO') {

        if (

            !this.filtros.desde ||

            !this.filtros.hasta

        ) return;


        if (

            this.filtros.desde >
            this.filtros.hasta

        ) {

            this.error =
                'La fecha desde no puede superar la fecha hasta.';

            return;

        }

    }

    this.pagina = 0;

    void this.cargar();

}


cambiarTipoFecha(): void {

    if (this.ocupado) return;

    this.aplicarFiltros();

}


cambiarPeriodo(): void {

    if (this.ocupado) return;

    this.filtros.desde = '';

    this.filtros.hasta = '';

    if (this.filtros.periodo === 'PERSONALIZADO') {

        return;

    }

    this.aplicarFiltros();

}


cambiarRangoFechas(): void {

    if (this.ocupado) return;

    this.aplicarFiltros();

}


    limpiarFiltros(): void {

        if (this.ocupado) return;

        this.filtros =
            filtrosInicialesRipley();

        this.pagina = 0;

        void this.cargar();

    }

    actualizar(): void {

        if (this.ocupado) return;


        void this.cargar();

    }


    // ==========================================
    // ABRIR SELECTOR DE ARCHIVO
    // ==========================================


    // ==========================================
    // ABRIR NUEVO REGISTRO MARKETPLACE
    // ==========================================

    nuevoRegistro(): void {

        if (this.ocupado) return;

        void this.router.navigate(

            ['/marketplace/ripley/nuevo'],

            {

                queryParams: {

                    empresa: this.filtros.empresa

                }

            }

        );

    }

    // ==========================================
    // FORMATO DE PRECIO EN SOLES
    // ==========================================

    formatoPrecio(
        valor: number | string | null | undefined
    ): string {

        if (
            valor === null ||
            valor === undefined ||
            valor === ''
        ) {
            return '—';
        }

        const precio = Number(valor);

        if (!Number.isFinite(precio)) {
            return '—';
        }

        return 'S/ ' + new Intl.NumberFormat(
            'en-US',
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        ).format(precio);

    }

    // ==========================================
    // FORMATO DE FECHA
    // ==========================================

    formatoFecha(
        valor: string | null | undefined
    ): string {


        if (!valor) return '—';


        if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {

            const [anio, mes, dia] =
                valor.split('-');

            return `${dia}/${mes}/${anio}`;

        }


        const fecha = new Date(valor);


        if (Number.isNaN(fecha.getTime())) {

            return valor;

        }


        return new Intl.DateTimeFormat(

            'es-PE',

            {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                timeZone: 'America/Lima'
            }

        ).format(fecha);

    }


    // ==========================================
    // FORMATO FECHA Y HORA
    // ==========================================

    formatoFechaHora(
        valor: string | null | undefined
    ): string {


        if (!valor) return '—';


        const fecha = new Date(valor);


        if (Number.isNaN(fecha.getTime())) {

            return valor;

        }


        return fecha.toLocaleString(

            'es-PE',

            {
                timeZone: 'America/Lima'
            }

        );

    }


    // ==========================================
    // TOTAL DE PAGINAS
    // ==========================================

    get totalPaginas(): number {

        return Math.max(

            1,

            Math.ceil(
                this.totalRegistros / this.limite
            )

        );

    }


    // ==========================================
    // RANGO DE REGISTROS
    // ==========================================

    get desdeRegistro(): number {

        return this.totalRegistros === 0

            ? 0

            : this.pagina * this.limite + 1;

    }


    get hastaRegistro(): number {

        return Math.min(

            (this.pagina + 1) * this.limite,

            this.totalRegistros

        );

    }


    // ==========================================
    // CAMBIAR FILAS POR PAGINA
    // ==========================================

    cambiarLimite(limite: number): void {

        if (this.ocupado || !this.limites.includes(limite)) return;


        this.limite = limite;

        this.pagina = 0;


        void this.cargar();

    }


    // ==========================================
    // PAGINA ANTERIOR
    // ==========================================

    anterior(): void {

        if (this.ocupado || this.pagina <= 0) return;


        this.pagina--;


        void this.cargar();

    }


    // ==========================================
    // PAGINA SIGUIENTE
    // ==========================================

    siguiente(): void {

        if (this.ocupado || this.pagina + 1 >= this.totalPaginas) return;


        this.pagina++;


        void this.cargar();

    }


    // ==========================================
    // CONTROL DE ERRORES
    // ==========================================

    // FACTURACION MASIVA (selección de la página actual)
    // MODIFICACION INDEPENDIENTE DE SERIES
    modificandoSeries = false;
    modificacionSeries: {
        empresa: string;
        items: { pedido: PedidoMarketplace; serie: string }[];
        indice: number;
    } | null = null;
    errorModificacion = '';

    puedeModificarSerie(item: PedidoMarketplace): boolean {
        return !item.eliminado && item.empresa === this.filtros.empresa &&
            item.canal === 'RIPLEY' && item.cantidad === 1 &&
            ['PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FACTURADO'].includes(item.estado) &&
            !!item.serie?.trim() &&
            !['cancelado', 'cancelados', 'cancelled', 'canceled'].includes(
                (item.estado_marketplace || '').trim().toLowerCase());
    }

    get seleccionadosModificables(): PedidoMarketplace[] {
        return this.registros.filter(item => this.seleccionados.has(item.id) && this.puedeModificarSerie(item));
    }

    abrirModificarSeries(): void {
        if (this.ocupado || !this.seleccionadosModificables.length) return;
        this.errorModificacion = '';
        this.mensajeExito = '';
        this.modificacionSeries = {
            empresa: this.filtros.empresa,
            items: this.seleccionadosModificables.map(p => ({ pedido: { ...p }, serie: p.serie || '' })),
            indice: 0
        };
    }

    cerrarModificarSeries(): void {
        if (this.modificandoSeries) return;
        this.modificacionSeries = null;
        this.errorModificacion = '';
    }

    anteriorSerie(): void {
        const m = this.modificacionSeries;
        if (!m || this.modificandoSeries || m.indice === 0) return;
        m.indice--;
        this.errorModificacion = '';
    }

    async siguienteSerie(): Promise<void> {
        const m = this.modificacionSeries;
        if (!m || this.modificandoSeries) return;
        this.errorModificacion = '';
        const actual = m.items[m.indice];
        actual.serie = normalizarSerie(actual.serie);
        if (!serieValida(actual.serie)) {
            this.errorModificacion = 'Ingresa una serie válida de 1 a 100 caracteres.';
            return;
        }
        if (m.indice < m.items.length - 1) {
            m.indice++;
            return;
        }
        const series = m.items.map(i => normalizarSerie(i.serie));
        if (series.some(s => !serieValida(s)) || new Set(series).size !== series.length) {
            this.errorModificacion = 'Revisa las series: no deben estar vacías ni repetidas.';
            return;
        }
        const cambios = m.items.filter((i, n) => series[n] !== i.pedido.serie).map(i => ({
            id: i.pedido.id, serie_anterior: i.pedido.serie || '', serie: normalizarSerie(i.serie)
        }));
        if (!cambios.length) {
            this.cerrarModificarSeries();
            this.mensajeExito = 'No se realizaron cambios.';
            return;
        }
        this.modificandoSeries = true;
        try {
            const cantidad = await this.servicio.modificarSeries(m.empresa, cambios);
            this.modificacionSeries = null;
            await this.cargar();
            this.mensajeExito = `${cantidad} series actualizadas correctamente.`;
        } catch (e) {
            this.errorModificacion = this.obtenerError(e);
        } finally {
            this.modificandoSeries = false;
        }
    }

    get ocupado(): boolean {

        return (

            this.facturando ||

            this.eliminando ||

            this.entregandoId !== null ||

            this.cargando ||

            this.popupEliminarVisible ||

            this.entregaPendiente !== null ||
            this.facturacionPendiente !== null ||
            this.modificandoSeries ||
            this.modificacionSeries !== null

        );

    }
    // ==========================================
    // VALIDAR ELIMINACION
    // ==========================================

    puedeEliminar(item: PedidoMarketplace): boolean {

        return (

            item.canal === 'RIPLEY' && item.empresa === this.filtros.empresa &&

            !item.eliminado &&

            item.estado !== 'ENTREGADO' &&

            item.estado !== 'FACTURADO' &&

            !item.serie?.trim() &&

            !item.fecha_entrega &&

            !item.fecha_facturacion &&

            !item.numero_comprobante?.trim()

        );

    }


    // ==========================================
    // VALIDAR SELECCION
    // ==========================================

    puedeSeleccionar(item: PedidoMarketplace): boolean {

        return !item.eliminado && (

            this.puedeFacturar(item) ||

            this.puedeModificarSerie(item) ||

            this.puedeEliminar(item)

        );

    }


    // ==========================================
    // REGISTROS SELECCIONABLES
    // ==========================================

    get seleccionables(): PedidoMarketplace[] {

        return this.registros.filter(
            item => this.puedeSeleccionar(item)
        );

    }


    // ==========================================
    // SELECCIONADOS PARA FACTURACION
    // ==========================================

    get seleccionadosFacturables(): string[] {

        return this.facturables

            .filter(item =>

                !item.eliminado &&

                this.seleccionados.has(item.id)

            )

            .map(item => item.id);

    }


    // ==========================================
    // SELECCIONADOS PARA ELIMINACION
    // ==========================================

    get seleccionadosEliminables(): string[] {

        return this.registros

            .filter(item =>

                this.seleccionados.has(item.id) &&

                this.puedeEliminar(item)

            )

            .map(item => item.id);

    }
    puedeFacturar(item: PedidoMarketplace): boolean {
        return !item.eliminado && item.canal === 'RIPLEY' && item.empresa === this.filtros.empresa &&
            item.estado === 'ENTREGADO' && !!item.serie?.trim() &&
            !['cancelado', 'cancelados', 'cancelled', 'canceled'].includes(
                (item.estado_marketplace || '').trim().toLowerCase()
            );
    }

    get facturables(): PedidoMarketplace[] {
        return this.registros.filter(item => this.puedeFacturar(item));
    }

    get todosSeleccionados(): boolean {

        const items = this.seleccionables;

        return items.length > 0 &&

            items.every(item =>
                this.seleccionados.has(item.id)
            );

    }


    seleccionarPedido(

        item: PedidoMarketplace,

        marcado: boolean

    ): void {

        if (
            this.ocupado ||
            !this.puedeSeleccionar(item)
        ) return;

        if (marcado) {

            this.seleccionados.add(item.id);

        } else {

            this.seleccionados.delete(item.id);

        }

    }


    seleccionarTodos(marcado: boolean): void {

        if (this.ocupado) return;

        this.seleccionados = new Set(

            marcado

                ? this.seleccionables.map(item => item.id)

                : []

        );

    }

    confirmarFacturacion(): void {
        if (this.ocupado || !this.seleccionadosFacturables.length) return;
        const ids = new Set(this.seleccionadosFacturables);
        const pedidos = this.facturables.filter(item => ids.has(item.id));
        if (pedidos.length !== ids.size) {
            this.error = 'La selección contiene pedidos no disponibles para facturar.';
            return;
        }
        this.error = '';
        this.mensajeExito = '';
        this.errorFacturacion = '';
        this.facturacionPendiente = {
            empresa: this.filtros.empresa,
            pedidos: pedidos.map(item => ({ ...item }))
        };
    }

    cerrarConfirmacionFacturacion(): void {
        if (this.facturando) return;
        this.facturacionPendiente = null;
        this.errorFacturacion = '';
    }

    async ejecutarFacturacionConfirmada(): Promise<void> {
        const pendiente = this.facturacionPendiente;
        if (!pendiente || this.facturando || this.cargando || this.eliminando || this.entregandoId !== null || this.entregaPendiente ||
            this.popupEliminarVisible) return;
        const empresa = this.filtros.empresa;
        const ids = pendiente.pedidos.map(item => item.id);
        if (empresa !== pendiente.empresa || !ids.length ||
            !pendiente.pedidos.every(p => this.facturables.some(item =>
                item.id === p.id && item.serie === p.serie))) {
            this.errorFacturacion = 'La selección cambió. Cancela y actualiza el listado.';
            return;
        }
        this.facturando = true;
        this.error = '';
        this.errorFacturacion = '';
        this.mensajeExito = '';
        try {
            const cantidad = await this.servicio.facturarPedidos(empresa, ids);
            this.seleccionados.clear();
            this.mensajeExito = `Se marcaron ${cantidad} pedidos como FACTURADO.`;
            this.facturacionPendiente = null;
            this.filtros.estado = 'TODOS';
            this.pagina = 0;
            await this.cargar();
        } catch (e) {
            this.errorFacturacion = this.obtenerError(e);
        } finally {
            this.facturando = false;
        }
    }
    // ==========================================
    // ABRIR POPUP DE ELIMINACION
    // ==========================================

    abrirEliminar(): void {

        if (this.ocupado) return;

        const ids = this.seleccionadosEliminables;

        if (!ids.length) return;

        this.idsEliminar = [...ids];

        this.empresaEliminacion =
            this.filtros.empresa;

        this.motivoEliminacion = '';

        this.errorEliminacion = '';

        this.popupEliminarVisible = true;

    }


    // ==========================================
    // CERRAR POPUP
    // ==========================================

    cerrarEliminar(): void {

        if (this.eliminando) return;

        this.popupEliminarVisible = false;

        this.motivoEliminacion = '';

        this.errorEliminacion = '';

        this.empresaEliminacion = '';

        this.idsEliminar = [];

    }


    // ==========================================
    // VALIDAR MOTIVO
    // ==========================================

    get motivoEliminacionValido(): boolean {

        const motivo =
            this.motivoEliminacion.trim();

        return motivo.length >= 1 &&

            motivo.length <= 1000;

    }


    // ==========================================
    // CONFIRMAR ELIMINACION LOGICA
    // ==========================================

    async confirmarEliminacion(): Promise<void> {

        if (

            this.eliminando ||
            this.facturando ||
            this.entregandoId !== null ||
            this.cargando ||
            !this.popupEliminarVisible ||

            !this.motivoEliminacionValido ||

            !this.idsEliminar.length ||

            this.empresaEliminacion !== this.filtros.empresa

        ) return;


        const empresa = this.empresaEliminacion;

        const ids = [...this.idsEliminar];

        const motivo = this.motivoEliminacion.trim();


        this.eliminando = true;

        this.errorEliminacion = '';

        this.error = '';

        this.mensajeExito = '';


        try {

            const cantidad =

                await this.servicio.eliminarPedidos(

                    empresa,

                    ids,

                    motivo

                );


            this.seleccionados.clear();
            for (const id of ids) delete this.seriesIngresadas[id];

            this.popupEliminarVisible = false;

            this.motivoEliminacion = '';

            this.idsEliminar = [];

            this.empresaEliminacion = '';

            this.pagina = 0;


            this.mensajeExito =

                `Se eliminaron correctamente ${cantidad} registros.`;


            await this.cargar();


        } catch (e) {

            this.errorEliminacion =
                this.obtenerError(e);

        } finally {

            this.eliminando = false;

        }

    }
    private obtenerError(e: unknown): string {

        if (e instanceof Error) {

            return e.message;

        }


        if (
            typeof e === 'object' &&
            e !== null &&
            'message' in e
        ) {

            return String(e.message);

        }


        return 'No se pudo completar la operación.';

    }

}
