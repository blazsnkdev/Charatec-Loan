import {
    Component,
    inject,
    OnInit,
    OnDestroy,
    ChangeDetectorRef,
    DestroyRef
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { A11yModule } from '@angular/cdk/a11y';

import { FormsModule } from '@angular/forms';
import {
    RouterLink,
    ActivatedRoute
} from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import {
    Venta,
    CANALES_VENTA,
    TIPOS_VENTA,
    soles,
    fechaVenta,
    totalAbonado,
    estadoPago,
    hoyPeru
} from '../../../core/models/venta.model';

import {
    VentasService,
    FiltrosVentas,
    TipoFechaVenta,
    IndicadoresVentas
} from '../../../core/services/ventas.service';


type PeriodoVenta =
    'TODAS' | 'HOY' | 'ESTE_MES' | 'MES_ESPECIFICO' | 'ESTE_ANIO' | 'RANGO';

@Component({

    selector: 'app-listado-ventas',

    imports: [
        FormsModule,
        RouterLink,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatIconModule,
        A11yModule
    ],

    templateUrl: './listado.component.html',

    styleUrl: './listado.component.css'

})
export class ListadoComponent implements OnInit, OnDestroy {

    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio = inject(VentasService);

    private readonly route = inject(ActivatedRoute);

    private readonly cdr = inject(ChangeDetectorRef);

    private readonly destroyRef = inject(DestroyRef);

    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly canales = CANALES_VENTA;

    readonly tipos = TIPOS_VENTA;

    readonly estados = [
        'PENDIENTE',
        'ENTREGADO',
        'CANCELADO',
        'NOTA DE CREDITO'
    ] as const;

    get estadosDisponibles() {

        return this.estados;

    }
    readonly tamanosPagina = [
        10, 15, 25, 50, 100
    ];


    // ==========================================
    // FUNCIONES DEL MODELO
    // ==========================================

    soles = soles;

    fecha = fechaVenta;

    totalAbonado = totalAbonado;

    estadoPago = estadoPago;


    // ==========================================
    // ESTADOS
    // ==========================================

    ventas: Venta[] = [];
    // ==========================================
    // SELECCION Y VISUALIZACION DE ARTICULOS
    // ==========================================

    seleccionados = new Set<string>();
    // ==========================================
    // AMPLIACION DE FECHA DE ENTREGA
    // ==========================================

    popupAmpliacionVisible = false;

    guardandoAmpliacion = false;

    nuevaFechaEntrega = '';

    errorAmpliacion = '';

    mensajeAmpliacion = '';

    separacionesAmpliar: Venta[] = [];
    popupArticulosVisible = false;

    cargandoArticulos = false;

    errorArticulos = '';

    articulosSeleccionados: {
        nombre: string;
        precio: number;
    }[] = [];

    private solicitudArticulos = 0;
    cargando = false;

    error = '';

    private solicitud = 0;

    private destruido = false;

    private temporizadorBusqueda:
        ReturnType<typeof setTimeout> | undefined;


    // ==========================================
    // FILTROS
    // ==========================================

    periodoVenta: PeriodoVenta = 'TODAS';

    ordenFecha: 'fecha_venta_asc' | 'fecha_venta_desc' = 'fecha_venta_desc';

    mesVenta = Number(hoyPeru().slice(5, 7));

    anioVenta = Number(hoyPeru().slice(0, 4));
    readonly tiposFecha: {

        valor: TipoFechaVenta;

        nombre: string;

    }[] = [

            {
                valor: 'VENTA',
                nombre: 'FECHA DE VENTA'
            },

            {
                valor: 'PROGRAMADA',
                nombre: 'FECHA PROGRAMADA'
            },

            {
                valor: 'REAL',
                nombre: 'FECHA DE ENTREGA REAL'
            },

            {
                valor: 'ACTUALIZACION',
                nombre: 'ÚLTIMA ACTUALIZACIÓN'
            }

        ];
    readonly mesesVenta = [
        'ENERO', 'FEBRERO', 'MARZO', 'ABRIL',
        'MAYO', 'JUNIO', 'JULIO', 'AGOSTO',
        'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'
    ];

    readonly aniosVenta = Array.from(
        { length: 7 },
        (_, i) => Number(hoyPeru().slice(0, 4)) - i
    );

    filtros: FiltrosVentas = {

        canal: '',

        tipo: '',

        estado: '',

        tipoFecha: 'VENTA',

        desde: '',

        hasta: '',

        buscar: ''

    };


    // ==========================================
    // PAGINACION
    // ==========================================

    pagina = 0;

    limite = 10;

    totalRegistros = 0;

    popupEliminarVisible = false;
    guardandoEliminacion = false;
    motivoEliminacion = '';
    errorEliminacion = '';
    mensajeEliminacion = '';
    idsEliminar: string[] = [];

    indicadores: IndicadoresVentas | null = null;
    errorIndicadores = '';


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

    ngOnInit(): void {

        this.route.queryParamMap.subscribe(params => {

            const estado = params.get('estado');

            this.filtros.estado =
                estado === 'PENDIENTE' ||
                    estado === 'ENTREGADO' ||
                    estado === 'CANCELADO' ||
                    estado === 'NOTA DE CREDITO'
                    ? estado
                    : '';

            this.pagina = 0;

            void this.cargar();

        });

    }

    tieneNotaCredito(v: Venta): boolean {
        return v.estado_entrega === 'CANCELADO' &&
            !!v.nota_credito_at;
    }

    estadoEntregaTexto(v: Venta): string {
        return this.tieneNotaCredito(v)
            ? 'NOTA DE CRÉDITO'
            : v.estado_entrega;
    }

    estadoPagoTexto(v: Venta): string {
        return this.tieneNotaCredito(v)
            ? 'CANCELADO'
            : estadoPago(v);
    }
    ngOnDestroy(): void {

        this.destruido = true;

        this.solicitud++;

        clearTimeout(this.temporizadorBusqueda);

    }


    // ==========================================
    // CONSULTAR VENTAS
    // ==========================================

    async cargar(): Promise<void> {

        if (

            this.destruido ||
            this.popupEliminarVisible ||
            this.guardandoEliminacion ||

            this.popupAmpliacionVisible ||

            this.guardandoAmpliacion

        ) return;


        this.seleccionados.clear();

        const actual = ++this.solicitud;

        this.error = '';
        this.indicadores = null;
        this.errorIndicadores = '';

        const filtrosConsulta = this.obtenerFiltrosConsulta();

        if (

            filtrosConsulta.desde &&
            filtrosConsulta.hasta &&
            filtrosConsulta.desde > filtrosConsulta.hasta

        ) {

            this.error =
                'La fecha inicial no puede ser mayor a la fecha final.';

            this.cargando = false;

            return;

        }

        this.cargando = true;

        try {

            const [resultado, resumen] = await Promise.all([
                this.servicio.listar(
                    filtrosConsulta,
                    this.pagina,
                    this.limite,
                    true,
                    this.ordenFecha
                ),
                this.servicio.obtenerIndicadores(filtrosConsulta, true)
                    .then(indicadores => ({ indicadores, error: '' }))
                    .catch(() => ({
                        indicadores: null,
                        error: 'No se pudieron calcular los indicadores.'
                    }))
            ]);

            if (actual !== this.solicitud) return;

            this.ventas = resultado.registros;

            this.totalRegistros = resultado.total;
            this.indicadores = resumen.indicadores;
            this.errorIndicadores = resumen.error;

            if (

                this.pagina > 0 &&
                this.pagina >= this.totalPaginas

            ) {

                this.pagina = Math.max(
                    0,
                    this.totalPaginas - 1
                );

                await this.cargar();

                return;

            }

        } catch (e) {

            if (actual !== this.solicitud) return;

            const err = e as { message?: string };

            this.error = err.message ||
                'No fue posible cargar las ventas.';

            this.ventas = [];

            this.totalRegistros = 0;

        } finally {

            if (
                actual === this.solicitud &&
                !this.destruido
            ) {

                this.cargando = false;

                this.cdr.markForCheck();

            }

        }

    }
    cambiarTipoOperacion(): void {

        this.filtros.estado = '';

        this.aplicarFiltros();

    }
    // ==========================================
    // PERIODOS DE FECHA DE VENTA (HORA DE PERU)
    // ==========================================

    cambiarPeriodoVenta(periodo: PeriodoVenta): void {

        this.periodoVenta = periodo;
        this.filtros.desde = '';
        this.filtros.hasta = '';

        if (periodo === 'MES_ESPECIFICO') {
            const hoy = hoyPeru();
            this.mesVenta = Number(hoy.slice(5, 7));
            this.anioVenta = Number(hoy.slice(0, 4));
        }

        this.aplicarFiltros();

    }

    private rangoMesVenta(anio: number, mes: number): {
        desde: string;
        hasta: string;
    } {
        const mesTexto = String(mes).padStart(2, '0');
        const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();

        return {
            desde: `${anio}-${mesTexto}-01`,
            hasta: `${anio}-${mesTexto}-${String(ultimoDia).padStart(2, '0')}`
        };
    }

    private obtenerFiltrosConsulta(): FiltrosVentas {

        const filtros = { ...this.filtros, desde: '', hasta: '' };
        const hoy = hoyPeru();
        const anio = Number(hoy.slice(0, 4));
        const mes = Number(hoy.slice(5, 7));

        switch (this.periodoVenta) {
            case 'HOY':
                return { ...filtros, desde: hoy, hasta: hoy };

            case 'ESTE_MES':
                return { ...filtros, ...this.rangoMesVenta(anio, mes) };

            case 'MES_ESPECIFICO':
                return {
                    ...filtros,
                    ...this.rangoMesVenta(this.anioVenta, this.mesVenta)
                };

            case 'ESTE_ANIO':
                return { ...filtros, desde: `${anio}-01-01`, hasta: `${anio}-12-31` };

            case 'RANGO':
                return {
                    ...filtros,
                    desde: this.filtros.desde || '',
                    hasta: this.filtros.hasta || ''
                };

            default:
                return filtros;
        }
    }

    aplicarFiltros(): void {

        clearTimeout(this.temporizadorBusqueda);

        this.pagina = 0;

        void this.cargar();

    }


    buscar(texto: string): void {

        this.filtros.buscar = texto;

        clearTimeout(this.temporizadorBusqueda);

        this.temporizadorBusqueda = setTimeout(

            () => this.aplicarFiltros(),

            350

        );

    }
    limpiarFiltros(): void {

        this.periodoVenta = 'TODAS';
        this.ordenFecha = 'fecha_venta_desc';

        const hoy = hoyPeru();

        this.mesVenta = Number(hoy.slice(5, 7));

        this.anioVenta = Number(hoy.slice(0, 4));

        this.filtros = {

            canal: '',

            tipo: '',

            estado: '',

            tipoFecha: 'VENTA',

            desde: '',

            hasta: '',

            buscar: ''

        };

        this.aplicarFiltros();

    }

    // ==========================================
    // CONTROL DE PAGINACION
    // ==========================================

    get totalPaginas(): number {

        return Math.max(

            1,

            Math.ceil(
                this.totalRegistros / this.limite
            )

        );

    }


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


    cambiarLimite(valor: number): void {

        this.limite = Number(valor);

        this.pagina = 0;

        void this.cargar();

    }


    anterior(): void {

        if (
            this.pagina <= 0 ||
            this.cargando
        ) return;

        this.pagina--;

        void this.cargar();

    }


    siguiente(): void {

        if (

            this.pagina + 1 >= this.totalPaginas ||
            this.cargando

        ) return;

        this.pagina++;

        void this.cargar();

    }
    // ==========================================
    // CAMBIAR TIPO DE FECHA
    // ==========================================

    cambiarTipoFecha(tipo: TipoFechaVenta): void {

        this.filtros.tipoFecha = tipo;

        this.aplicarFiltros();

    }
    // ==========================================
    // FORMATO FECHA DE ENTREGA REAL
    // ==========================================

    fechaEntregaReal(valor: string | null): string {

        if (!valor) return '—';

        const fecha = new Date(valor);

        if (!Number.isFinite(fecha.getTime())) {

            return '—';

        }

        return new Intl.DateTimeFormat(

            'es-PE',

            {

                timeZone: 'America/Lima',

                day: '2-digit',

                month: '2-digit',

                year: 'numeric'

            }

        ).format(fecha);

    }

    // ==========================================
    // FORMATO HORA DE ULTIMA ACTUALIZACION
    // ==========================================

    horaActualizacion(valor: string | null): string {
        if (!valor) return '—';
        const fecha = new Date(valor);
        if (!Number.isFinite(fecha.getTime())) return '—';

        return new Intl.DateTimeFormat('es-PE', {
            timeZone: 'America/Lima',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).format(fecha);
    }

    // ==========================================
    // AMPLIAR FECHA PROGRAMADA DE ENTREGA
    // ==========================================

    get puedeEliminarSeleccion(): boolean {
        const seleccion = this.ventasSeleccionadas;
        return !this.cargando && !this.popupArticulosVisible &&
            !this.popupAmpliacionVisible && !this.guardandoAmpliacion &&
            !this.popupEliminarVisible && !this.guardandoEliminacion &&
            seleccion.length > 0 && seleccion.length <= 100 &&
            seleccion.length === this.seleccionados.size &&
            seleccion.every(v =>
                !this.tieneNotaCredito(v) &&
                (v.canal === 'TIKTOK' || v.canal === 'PAGINA WEB') &&
                (v.tipo === 'VENTA' || v.tipo === 'SEPARACION') &&
                (v.estado_entrega === 'PENDIENTE' || v.estado_entrega === 'CANCELADO') &&
                !v.fecha_entregado && !(v.abonos || []).length
            );
    }

    abrirEliminacion(): void {
        if (!this.puedeEliminarSeleccion) return;
        this.idsEliminar = this.ventasSeleccionadas.map(v => v.id);
        this.motivoEliminacion = '';
        this.errorEliminacion = '';
        this.mensajeEliminacion = '';
        this.popupEliminarVisible = true;
    }

    cerrarEliminacion(): void {
        if (this.guardandoEliminacion) return;
        this.popupEliminarVisible = false;
        this.idsEliminar = [];
        this.motivoEliminacion = '';
        this.errorEliminacion = '';
    }

    async confirmarEliminacion(): Promise<void> {
        if (!this.popupEliminarVisible || this.guardandoEliminacion ||
            !this.idsEliminar.length || !this.motivoEliminacion.trim() ||
            this.motivoEliminacion.trim().length > 1000) return;
        this.guardandoEliminacion = true;
        this.errorEliminacion = '';
        try {
            const cantidad = await this.servicio.eliminarSeleccionados(
                [...this.idsEliminar], this.motivoEliminacion
            );
            if (this.destruido) return;
            this.mensajeEliminacion = `${cantidad} registro(s) eliminado(s) correctamente.`;
            this.guardandoEliminacion = false;
            this.cerrarEliminacion();
            this.seleccionados.clear();
            await this.cargar();
        } catch (e: unknown) {
            if (this.destruido) return;
            this.errorEliminacion = typeof e === 'object' && e !== null && 'message' in e
                ? String(e.message) : 'No se pudo eliminar la selección.';
        } finally {
            this.guardandoEliminacion = false;
            if (!this.destruido) this.cdr.markForCheck();
        }
    }

    get ventasSeleccionadas(): Venta[] {

        return this.ventas.filter(

            v => this.seleccionados.has(v.id)

        );

    }


    // ==========================================
    // VALIDAR SEPARACION PENDIENTE
    // ==========================================

    puedeAmpliarVenta(v: Venta): boolean {

        return (

            (
                v.canal === 'TIKTOK' ||
                v.canal === 'PAGINA WEB'
            ) &&

            (v.tipo === 'VENTA' || v.tipo === 'SEPARACION') &&

            v.estado_entrega === 'PENDIENTE' &&

            !v.fecha_entregado

        );

    }


    // ==========================================
    // HABILITAR BOTON DE AMPLIACION
    // ==========================================

    get puedeAmpliarEntrega(): boolean {

        const seleccion = this.ventasSeleccionadas;

        return (

            !this.cargando &&

            !this.popupArticulosVisible &&
            !this.popupEliminarVisible &&
            !this.guardandoEliminacion &&

            !this.popupAmpliacionVisible &&

            !this.guardandoAmpliacion &&

            seleccion.length > 0 &&

            seleccion.length === this.seleccionados.size &&

            seleccion.every(
                v => this.puedeAmpliarVenta(v)
            )

        );

    }


    // ==========================================
    // CALCULAR FECHA MINIMA PERMITIDA
    // ==========================================

    get hayEntregasVencidas(): boolean {
        const hoy = hoyPeru();
        return this.separacionesAmpliar.some(v => v.fecha_entrega < hoy);
    }

    get fechaMinimaAmpliacion(): string {
        const hoy = hoyPeru();
        let minima = hoy;

        // Si hay algún plazo vencido, exigir una fecha futura (desde mañana).
        if (this.hayEntregasVencidas) {
            const manana = new Date(`${hoy}T00:00:00Z`);
            manana.setUTCDate(manana.getUTCDate() + 1);
            minima = manana.toISOString().slice(0, 10);
        }

        // Nunca programar la entrega antes de la venta.
        for (const venta of this.separacionesAmpliar) {
            if (venta.fecha_venta > minima) minima = venta.fecha_venta;
        }
        return minima;
    }

    // ==========================================
    // VALIDAR NUEVA FECHA
    // ==========================================

    get fechaAmpliacionValida(): boolean {
        const nueva = this.nuevaFechaEntrega;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(nueva)) return false;
        const fecha = new Date(`${nueva}T00:00:00Z`);
        if (!Number.isFinite(fecha.getTime()) ||
            fecha.toISOString().slice(0, 10) !== nueva) return false;

        return this.separacionesAmpliar.length > 0 &&
            nueva >= this.fechaMinimaAmpliacion &&
            this.separacionesAmpliar.every(v => this.puedeAmpliarVenta(v)) &&
            this.separacionesAmpliar.some(v => v.fecha_entrega !== nueva);
    }


    // ==========================================
    // ABRIR POPUP
    // ==========================================

    abrirAmpliacionEntrega(): void {

        if (!this.puedeAmpliarEntrega) return;


        clearTimeout(this.temporizadorBusqueda);


        this.separacionesAmpliar =

            this.ventasSeleccionadas.map(v => ({

                ...v

            }));


        this.errorAmpliacion = '';

        this.mensajeAmpliacion = '';

        this.nuevaFechaEntrega = '';

        this.popupAmpliacionVisible = true;

    }


    // ==========================================
    // CERRAR POPUP
    // ==========================================

    cerrarAmpliacionEntrega(): void {

        if (this.guardandoAmpliacion) return;


        this.popupAmpliacionVisible = false;

        this.nuevaFechaEntrega = '';

        this.errorAmpliacion = '';

        this.separacionesAmpliar = [];

    }


    // ==========================================
    // GUARDAR NUEVA FECHA DE ENTREGA
    // ==========================================

    async confirmarAmpliacionEntrega(): Promise<void> {

        if (

            !this.popupAmpliacionVisible ||

            this.guardandoAmpliacion ||

            !this.fechaAmpliacionValida ||

            this.destruido

        ) {

            return;

        }


        if (

            !this.separacionesAmpliar.every(

                v => this.puedeAmpliarVenta(v)

            )

        ) {

            this.errorAmpliacion =

                'Solo se pueden editar ventas o separaciones pendientes de entrega.';

            return;

        }


        const cambios = this.separacionesAmpliar
            .filter(v => v.fecha_entrega !== this.nuevaFechaEntrega)
            .map(v => ({
                id: v.id,
                fecha_anterior: v.fecha_entrega
            }));


        const nuevaFecha = this.nuevaFechaEntrega;


        this.guardandoAmpliacion = true;

        this.errorAmpliacion = '';


        try {

            const cantidad =

                await this.servicio.ampliarFechaEntrega(

                    cambios,

                    nuevaFecha

                );


            if (this.destruido) return;


            this.guardandoAmpliacion = false;

            this.cerrarAmpliacionEntrega();

            this.seleccionados.clear();


            this.mensajeAmpliacion =

                `${cantidad} registro(s) actualizado(s) correctamente. ` +

                `Nueva fecha de entrega: ${this.fecha(nuevaFecha)}.`;


            await this.cargar();


        } catch (e) {

            if (this.destruido) return;


            this.errorAmpliacion =

                (e as { message?: string })?.message ||

                'No fue posible editar la fecha de entrega.';


        } finally {

            if (!this.destruido) {

                this.guardandoAmpliacion = false;

                this.cdr.markForCheck();

            }

        }

    }
    // ==========================================
    // SELECCION DE VENTAS
    // ==========================================

    get todosSeleccionados(): boolean {

        return this.ventas.length > 0 &&
            this.ventas.every(
                v => this.seleccionados.has(v.id)
            );

    }

    seleccionarVenta(v: Venta, checked: boolean): void {

        if (

            this.cargando ||

            this.popupArticulosVisible ||
            this.popupEliminarVisible ||
            this.guardandoEliminacion ||

            this.popupAmpliacionVisible ||

            this.guardandoAmpliacion

        ) return;

        if (checked) {

            this.seleccionados.add(v.id);

        } else {

            this.seleccionados.delete(v.id);

        }

    }

    seleccionarTodos(checked: boolean): void {

        if (

            this.cargando ||

            this.popupArticulosVisible ||
            this.popupEliminarVisible ||
            this.guardandoEliminacion ||

            this.popupAmpliacionVisible ||

            this.guardandoAmpliacion

        ) return;

        this.seleccionados.clear();

        if (checked) {

            for (const venta of this.ventas) {

                this.seleccionados.add(venta.id);

            }

        }

    }


    // ==========================================
    // VISUALIZAR ARTICULOS POR UNIDAD
    // ==========================================

    async abrirArticulos(): Promise<void> {

        if (

            this.cargando ||

            this.popupArticulosVisible ||
            this.popupEliminarVisible ||
            this.guardandoEliminacion ||

            this.popupAmpliacionVisible ||

            this.guardandoAmpliacion ||

            !this.seleccionados.size

        ) return;

        const ids = this.ventas
            .filter(v => this.seleccionados.has(v.id))
            .map(v => v.id);

        const solicitud = ++this.solicitudArticulos;

        this.popupArticulosVisible = true;
        this.cargandoArticulos = true;
        this.errorArticulos = '';
        this.articulosSeleccionados = [];

        try {

            const articulos =
                await this.servicio.listarArticulosSeleccionados(ids);

            if (
                solicitud !== this.solicitudArticulos ||
                this.destruido
            ) return;

            this.articulosSeleccionados = articulos;

        } catch (e) {

            if (
                solicitud !== this.solicitudArticulos ||
                this.destruido
            ) return;

            this.errorArticulos =
                (e as { message?: string })?.message ||
                'No fue posible consultar los artículos.';

        } finally {

            if (
                solicitud === this.solicitudArticulos &&
                !this.destruido
            ) {

                this.cargandoArticulos = false;
                this.cdr.markForCheck();

            }

        }

    }

    cerrarArticulos(): void {

        this.solicitudArticulos++;

        this.popupArticulosVisible = false;
        this.cargandoArticulos = false;
        this.errorArticulos = '';
        this.articulosSeleccionados = [];

    }
    // ==========================================
    // NUMERO DE DOCUMENTO
    // ==========================================

    numero(v: Venta): string {

        return String(v.numero).padStart(6, '0');

    }


    // ==========================================
    // FECHAS DE ENTREGA
    // ==========================================

    entregaVencida(v: Venta): boolean {

        return v.estado_entrega === 'PENDIENTE' &&
            v.fecha_entrega < hoyPeru();

    }


    entregaHoy(v: Venta): boolean {

        return v.estado_entrega === 'PENDIENTE' &&
            v.fecha_entrega === hoyPeru();

    }

}
