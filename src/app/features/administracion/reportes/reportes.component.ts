import {
    Component,
    inject,
    ChangeDetectorRef,
    OnDestroy
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

import {
    totalAbonado,
    saldoVenta,
    estadoPago
} from '../../../core/models/venta.model';

import {
    total
} from '../../../core/models/movimiento.model';

import {
    MODULOS_REPORTE,
    MODALIDADES_REPORTE,
    CRITERIOS_FECHA_REPORTE,
    CANALES_REPORTE_VENTAS,
    PLATAFORMAS_REPORTE,
    RECEPTORES_REPORTE,
    PERIODOS_REPORTE,
    MESES,
    FiltrosReporte,
    ResultadoReporte,
    filtrosIniciales,
    formatoImporte,
    formatoFechaReporte,
    fechaActualPeru,
    COLUMNAS_CONSOLIDADO,
    COLUMNAS_UNIDADES_MOVIMIENTO,
    valoresUnidadMovimiento,
    totalesUnidadesMovimiento,
    operacionesConsolidadas,
    valoresConsolidado,
    resumenConsolidado,
    textoIndicadorConsolidado,
    criterioConsolidado
} from '../../../core/models/reporte.model';

import {
    ReportesService
} from '../../../core/services/reportes.service';

import {
    ExportacionService
} from '../../../core/services/exportacion.service';

import {
    ReportePdfService
} from '../../../core/services/reporte-pdf.service';


// ==========================================
// MODELO INTERNO DE LA TABLA
// ==========================================

interface ColumnaReporte {

    titulo: string;

    numerica?: boolean;

}


interface FilaReporte {

    id: string;

    celdas: string[];

}


@Component({

    selector: 'app-reportes',

    standalone: true,

    imports: [

        FormsModule,

        MatButtonModule,

        MatFormFieldModule,

        MatInputModule,

        MatSelectModule,

        MatPaginatorModule

    ],

    templateUrl: './reportes.component.html',

    styleUrl: './reportes.component.css'

})
export class ReportesComponent implements OnDestroy {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio =
        inject(ReportesService);

    private readonly exportacion =
        inject(ExportacionService);

    private readonly pdf =
        inject(ReportePdfService);

    private readonly cdr =
        inject(ChangeDetectorRef);


    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly modulos = [
        { valor: 'TODOS', nombre: 'Todos los módulos (consolidado)' },
        ...MODULOS_REPORTE
    ] as const;
    readonly modalidades = MODALIDADES_REPORTE;
    // ==========================================
    // CRITERIOS DE FECHA
    // ==========================================

    get esConsolidado(): boolean { return this.filtros.modulo === 'TODOS'; }
    get permiteCriterioFecha(): boolean { return this.filtros.modulo === 'VENTAS' || this.filtros.modulo === 'PEDIDOS' || this.esConsolidado; }

    get criteriosFechaDisponibles() {
        if (this.esConsolidado) {
            return [
                { valor: 'VENTA' as const, nombre: 'Fecha de venta / compra / registro' },
                { valor: 'ENTREGA' as const, nombre: 'Fecha de entrega / recepción real' }
            ];
        }


        if (this.filtros.modulo === 'VENTAS') {

            return CRITERIOS_FECHA_REPORTE.filter(c =>

                c.valor === 'VENTA' ||
                c.valor === 'ENTREGA'

            );

        }

        if (this.filtros.modulo === 'PEDIDOS') {

            return CRITERIOS_FECHA_REPORTE.filter(c => {

                if (c.valor === 'VENTA') return false;

                if (c.valor === 'DESPACHO') {

                    return this.filtros.canal === 'SAGA FALABELLA';

                }

                return true;

            });

        }

        return [];

    }

    get criterioFechaTexto(): string {

        const criterio =
            this.resultado?.filtros.criterioFecha ??
            this.filtros.criterioFecha;

        if (this.esConsolidado) return criterioConsolidado(criterio);
        return CRITERIOS_FECHA_REPORTE.find(

            c => c.valor === criterio

        )?.nombre || '';

    }
    get permiteModalidad(): boolean {

        return this.filtros.modulo === 'VENTAS' ||
            this.filtros.modulo === 'PEDIDOS' ||
            this.filtros.modulo === 'MOVIMIENTOS';

    }

    get esReporteUnidades(): boolean {

        return this.resultado?.filtros.modalidad === 'UNIDADES';

    }
    readonly periodos = PERIODOS_REPORTE;

    readonly meses = MESES;

    readonly canales = CANALES_REPORTE_VENTAS;
    readonly receptores = RECEPTORES_REPORTE;
    readonly plataformasMarketplace = PLATAFORMAS_REPORTE;

    get empresasMarketplace(): readonly string[] {
        return this.filtros.canal === 'SAGA FALABELLA'
            ? ['CHARATEC', 'CORPORACION CHARATEC'] : ['CHARATEC'];
    }

    get empresaFija(): boolean {
        return this.esPedidos && this.filtros.canal !== 'SAGA FALABELLA';
    }

    cambiarPlataforma(): void {

        this.filtros.empresa =
            this.empresaFija ? 'CHARATEC' : '';

        this.filtros.estado = '';

        if (!this.criteriosFechaDisponibles.some(

            c => c.valor === this.filtros.criterioFecha

        )) {

            this.filtros.criterioFecha = 'COMPRA';

        }

        this.invalidarResultado();

    }

    readonly estadosMarketplace = [
        'PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FACTURADO', 'CANCELADO'
    ] as const;

    get esPedidos(): boolean {
        return this.filtros.modulo === 'PEDIDOS';
    }

    readonly tamaniosPagina = [

        10, 15, 25, 50, 100

    ];


    readonly tiposVenta = [

        'VENTA',

        'SEPARACION'

    ];


    readonly tiposMovimiento = [

        'PASE',

        'PRESTAMO',

        'VENTA'

    ];


    readonly estadosVenta = [

        'PENDIENTE',

        'ENTREGADO',

        'CANCELADO'

    ];


    readonly estadosMovimiento = [

        'PENDIENTE',

        'RECIBIDO'

    ];


    readonly anios = Array.from(

        { length: 10 },

        (_, i) =>

            Number(
                fechaActualPeru().slice(0, 4)
            ) - i

    );


    // ==========================================
    // ESTADOS DEL COMPONENTE
    // ==========================================

    filtros: FiltrosReporte =
        filtrosIniciales();

    resultado: ResultadoReporte | null = null;

    columnas: ColumnaReporte[] = [];

    filas: FilaReporte[] = [];

    busy = false;

    exportando: 'EXCEL' | 'PDF' | null = null;

    error = '';

    mensaje = '';

    private destruido = false;


    // ==========================================
    // PAGINACION
    // ==========================================

    pagina = 0;

    tamanioPagina = 15;


    get filasVisibles(): FilaReporte[] {

        const inicio =

            this.pagina * this.tamanioPagina;

        return this.filas.slice(

            inicio,

            inicio + this.tamanioPagina

        );

    }


    cambiarPagina(event: PageEvent): void {

        this.pagina = event.pageIndex;

        this.tamanioPagina = event.pageSize;

    }


    // ==========================================
    // ESTADOS GENERALES
    // ==========================================

    get bloqueado(): boolean {

        return this.busy ||

            this.exportando !== null;

    }


    get puedeExportar(): boolean {

        return !this.bloqueado &&

            this.resultado !== null &&

            this.resultado.cantidad > 0;

    }


    get tiposDisponibles(): readonly string[] {

        if (this.esPedidos) return [];

        return this.filtros.modulo === 'MOVIMIENTOS'

            ? this.tiposMovimiento

            : this.tiposVenta;

    }


    get estadosDisponibles(): readonly string[] {

        if (this.esConsolidado) return ['PENDIENTE', 'COMPLETADO', 'CANCELADO'];
        if (this.esPedidos) return this.estadosMarketplace;

        if (this.filtros.modulo === 'ABONOS') {

            return [];

        }

        return this.filtros.modulo === 'MOVIMIENTOS'

            ? this.estadosMovimiento

            : this.estadosVenta;

    }


    get nombreModulo(): string {

        const modulo =

            this.resultado?.modulo ||

            this.filtros.modulo;

        return this.modulos.find(

            m => m.valor === modulo

        )?.nombre || '';

    }


    get rangoTexto(): string {

        if (!this.resultado) {

            return 'Consulta los registros antes de exportar.';

        }

        const { desde, hasta } =
            this.resultado.rango;

        if (!desde && !hasta) {

            return 'Todos los registros';

        }

        return `${desde

            ? formatoFechaReporte(desde)

            : 'Sin límite inicial'

            } — ${hasta

                ? formatoFechaReporte(hasta)

                : 'Sin límite final'

            }`;

    }


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

    ngOnDestroy(): void {

        this.destruido = true;

    }


    cambiarModulo(): void {

        this.filtros.tipo = '';

        this.filtros.canal =
            this.esPedidos ? 'SAGA FALABELLA' : '';

        this.filtros.empresa = '';

        this.filtros.estado = '';

        this.filtros.moneda = '';

        this.filtros.receptor = '';

        if (this.filtros.modulo === 'PEDIDOS') {

            this.filtros.criterioFecha = 'COMPRA';

        } else if (this.filtros.modulo === 'VENTAS' || this.esConsolidado) {

            this.filtros.criterioFecha = 'VENTA';

        } else {

            delete this.filtros.criterioFecha;

        }

        if (!this.permiteModalidad) {

            this.filtros.modalidad = 'OPERACIONES';

        }

        this.invalidarResultado();

    }

    // ==========================================
    // INVALIDAR RESULTADO
    // ==========================================

    invalidarResultado(): void {

        this.resultado = null;

        this.columnas = [];

        this.filas = [];
        this.indicadoresConsolidado = [];
        this.pagina = 0;

        this.error = '';

        this.mensaje = '';

    }


    // ==========================================
    // LIMPIAR FILTROS
    // ==========================================

    limpiarFiltros(): void {

        if (this.bloqueado) return;

        this.filtros = filtrosIniciales();

        this.ordenReporte = 'DESC';

        this.invalidarResultado();

    }


    // ==========================================
    // FORMATO DE NUMERACION
    // ==========================================

    private numero(valor: number): string {

        return String(valor).padStart(6, '0');

    }


    indicadoresConsolidado: { etiqueta: string; texto: string; moneda?: string }[] = [];

    private prepararConsolidado(

        resultado: ResultadoReporte

    ): void {

        this.columnas = COLUMNAS_CONSOLIDADO.map(

            titulo => ({

                titulo,

                numerica: [

                    'Unidades',
                    'Importe',
                    'Abonado',
                    'Saldo'

                ].includes(titulo)

            })

        );


        this.filas = operacionesConsolidadas(resultado)

            .map(r => ({

                id: r.id,

                celdas: valoresConsolidado(r)

                    .map((valor, indice) => {

                        if (valor == null) return '—';

                        const titulo =
                            COLUMNAS_CONSOLIDADO[indice];

                        if (

                            typeof valor === 'number' &&

                            [
                                'Importe',
                                'Abonado',
                                'Saldo'
                            ].includes(titulo)

                        ) {

                            return valor.toFixed(2);

                        }

                        return String(valor);

                    })

            }));


        this.indicadoresConsolidado =

            resumenConsolidado(resultado)

                .map(i => ({

                    etiqueta: i.etiqueta,

                    texto: textoIndicadorConsolidado(i),

                    moneda: i.moneda

                }));

    }
    private prepararTabla(
        resultado: ResultadoReporte
    ): void {

        if (
            resultado.filtros.modalidad === 'UNIDADES' &&
            (
                resultado.modulo === 'VENTAS' ||
                resultado.modulo === 'PEDIDOS' ||
                resultado.modulo === 'MOVIMIENTOS'
            )
        ) {

            this.prepararUnidades(resultado);

            this.pagina = 0;

            return;

        }

        switch (resultado.modulo) {

            case 'TODOS':
                this.prepararConsolidado(resultado);
                break;
            case 'VENTAS':

                this.prepararVentas(resultado);

                break;

            case 'MOVIMIENTOS':

                this.prepararMovimientos(resultado);

                break;

            case 'ABONOS':

                this.prepararAbonos(resultado);

                break;

            case 'PEDIDOS':

                this.prepararPedidos(resultado);

                break;

        }

        this.pagina = 0;

    }

    // ==========================================
    // TABLA DE REPORTE POR UNIDADES
    // ==========================================

    private prepararUnidades(
        resultado: ResultadoReporte
    ): void {

        const unidades = resultado.unidades || [];

        if (resultado.modulo === 'MOVIMIENTOS') {
            this.columnas = COLUMNAS_UNIDADES_MOVIMIENTO.map((titulo, i) => ({
                titulo,
                numerica: i === 8 || i === 10
            }));
            this.filas = unidades.map(u => ({
                id: u.id,
                celdas: valoresUnidadMovimiento(u).map((valor, i) =>
                    i === 10 && typeof valor === 'number'
                        ? formatoImporte(valor, u.moneda || 'USD')
                        : String(valor)
                )
            }));
            return;
        }

        // ======================================
        // MARKETPLACE
        // ======================================

        if (resultado.modulo === 'PEDIDOS') {

            const mostrarEmpresa =
                resultado.filtros.canal === 'SAGA FALABELLA';

            this.columnas = [

                { titulo: 'N.º' },

                { titulo: 'SKU' },

                { titulo: 'Fecha de compra' },

                { titulo: 'N.º pedido' },

                ...(mostrarEmpresa
                    ? [{ titulo: 'Empresa' }]
                    : []),

                { titulo: 'Artículo' },

                { titulo: 'Serie' },

                { titulo: 'Fecha de envío' },
                { titulo: 'Fecha de entrega' },

                { titulo: 'Fecha de facturación' },

                { titulo: 'Estado' }

            ];

            this.filas = unidades.map(u => ({

                id: u.id,

                celdas: [

                    String(u.correlativo),

                    u.sku || '—',

                    formatoFechaReporte(u.fecha_venta),

                    u.numero_operacion,

                    ...(mostrarEmpresa
                        ? [u.empresa]
                        : []),

                    u.articulo,

                    u.serie || '—',
                    formatoFechaReporte(u.fecha_envio),

                    formatoFechaReporte(u.fecha_entrega),

                    formatoFechaReporte(u.fecha_facturacion ?? null),

                    u.estado
                ]

            }));

            return;

        }

        // ======================================
        // TIKTOK Y PAGINA WEB
        // ======================================

        this.columnas = [

            { titulo: 'N.º' },

            { titulo: 'N.º venta' },

            { titulo: 'Canal' },

            { titulo: 'Fecha de venta' },

            { titulo: 'Artículo' },

            { titulo: 'Serie' },

            { titulo: 'Fecha de entrega' },

            { titulo: 'Estado de pago' },

            { titulo: 'Estado' },

            {
                titulo: 'Precio unitario S/',
                numerica: true
            }

        ];

        this.filas = unidades.map(u => ({

            id: u.id,

            celdas: [

                String(u.correlativo),

                u.numero_operacion,

                u.canal,

                formatoFechaReporte(u.fecha_venta),

                u.articulo,

                u.serie || '—',

                formatoFechaReporte(u.fecha_entrega),

                u.estado_pago,

                u.estado,

                u.precio_unitario == null
                    ? '—'
                    : formatoImporte(u.precio_unitario)

            ]

        }));

    }

    // ==========================================
    // IMPORTE TOTAL POR UNIDADES
    // ==========================================

    get importesUnidadesMovimiento(): string {
        return totalesUnidadesMovimiento(this.resultado?.unidades || [])
            .map(t => formatoImporte(t.importe, t.moneda))
            .join(' · ');
    }

    get importeUnidades(): number {

        return (this.resultado?.unidades || [])

            .filter(u => u.estado !== 'CANCELADO')

            .reduce((suma, u) =>

                suma + Math.round(
                    Number(u.precio_unitario ?? 0) * 100
                ),

                0

            ) / 100;

    }

    get importeUnidadesTexto(): string {

        return formatoImporte(this.importeUnidades);

    }

    // ==========================================
    // TABLA DE VENTAS
    // ==========================================

    private prepararVentas(

        resultado: ResultadoReporte

    ): void {

        this.columnas = [

            { titulo: 'N.º' },

            { titulo: 'Fecha' },

            { titulo: 'Canal' },

            { titulo: 'Tipo' },

            { titulo: 'Cliente' },

            { titulo: 'Responsable' },

            {
                titulo: 'Total S/',
                numerica: true
            },

            {
                titulo: 'Abonado S/',
                numerica: true
            },

            {
                titulo: 'Saldo S/',
                numerica: true
            },

            { titulo: 'Estado de pago' },

            { titulo: 'Entrega' }

        ];


        this.filas = resultado.ventas.map(v => ({

            id: v.id,

            celdas: [

                this.numero(v.numero),

                formatoFechaReporte(v.fecha_venta),

                v.canal,

                v.tipo,

                `${v.nombres} ${v.apellidos}`,

                v.responsable,

                formatoImporte(Number(v.total)),

                formatoImporte(totalAbonado(v)),

                v.estado_entrega === 'CANCELADO'

                    ? '—'

                    : formatoImporte(saldoVenta(v)),

                estadoPago(v),

                v.estado_entrega

            ]

        }));

    }


    // ==========================================
    // TABLA DE MOVIMIENTOS
    // ==========================================

    private prepararMovimientos(

        resultado: ResultadoReporte

    ): void {

        this.columnas = [

            { titulo: 'N.º' },

            { titulo: 'Fecha de registro' },

            { titulo: 'Tipo' },

            { titulo: 'Emisor' },

            { titulo: 'Receptor' },

            { titulo: 'Responsable' },

            {
                titulo: 'Unidades',
                numerica: true
            },

            { titulo: 'Moneda' },

            {
                titulo: 'Importe',
                numerica: true
            },

            { titulo: 'Estado' }

        ];


        this.filas = resultado.movimientos.map(m => ({

            id: m.id,

            celdas: [

                this.numero(m.numero),

                formatoFechaReporte(m.creado_at),

                m.tipo,

                m.emisor,

                m.receptor,

                m.responsable,

                String(

                    (m.items || []).reduce(

                        (suma, item) =>

                            suma + Number(item.cantidad),

                        0

                    )

                ),

                m.moneda || 'USD',

                formatoImporte(

                    total(m),

                    m.moneda || 'USD'

                ),

                m.recibido_at

                    ? 'RECIBIDO'

                    : 'PENDIENTE'

            ]

        }));

    }


    // ==========================================
    // TABLA DE ABONOS
    // ==========================================

    private prepararAbonos(

        resultado: ResultadoReporte

    ): void {

        this.columnas = [

            { titulo: 'N.º venta' },

            { titulo: 'Fecha y hora' },

            { titulo: 'Canal' },

            { titulo: 'Tipo' },

            { titulo: 'Cliente' },

            { titulo: 'Medio de pago' },

            { titulo: 'N.º operación' },

            {
                titulo: 'Monto S/',
                numerica: true
            }

        ];


        this.filas = resultado.abonos.map(a => ({

            id: a.id,

            celdas: [

                this.numero(a.numero_venta),

                formatoFechaReporte(a.creado_at),

                a.canal,

                a.tipo,

                a.cliente,

                a.medio_pago,

                a.numero_operacion || '—',

                formatoImporte(Number(a.monto))

            ]

        }));

    }


    // ==========================================
    // TABLA DE PEDIDOS MARKETPLACE
    // ==========================================

    get importePedidos(): number {
        return (this.resultado?.pedidos || []).reduce((suma, p) =>
            suma + (p.estado === 'CANCELADO' || p.precio_unitario == null ? 0 : Number(p.precio_unitario) * Number(p.cantidad)), 0);
    }

    get importePedidosTexto(): string {
        return formatoImporte(this.importePedidos);
    }

    get pedidosSinPrecio(): number {
        return (this.resultado?.pedidos || []).filter(p => p.estado !== 'CANCELADO' && p.precio_unitario == null).length;
    }

    private prepararPedidos(resultado: ResultadoReporte): void {

        this.columnas = [
            { titulo: 'N.º pedido' },
            { titulo: 'Empresa' },
            { titulo: 'Plataforma' },
            { titulo: 'Fecha de compra' },
            { titulo: 'SKU' },
            { titulo: 'Artículo' },
            { titulo: 'Cantidad', numerica: true },
            { titulo: 'Precio unitario', numerica: true },
            { titulo: 'Importe', numerica: true },
            { titulo: 'Serie' },
            { titulo: 'Envío prometido' },
            { titulo: 'Estado plataforma' },
            { titulo: 'Estado' },
            { titulo: 'Fecha de entrega' },
            { titulo: 'Fecha de facturación' }
        ];

        this.filas = (resultado.pedidos || []).map(p => ({
            id: p.id,
            celdas: [
                p.numero_pedido,
                p.empresa,
                p.canal,
                formatoFechaReporte(p.fecha_compra),
                p.sku || '—',
                p.articulo || '—',
                String(p.cantidad),
                p.precio_unitario == null ? '—' : formatoImporte(Number(p.precio_unitario)),
                p.precio_unitario == null ? '—' : formatoImporte(Number(p.precio_unitario) * Number(p.cantidad)),
                p.serie || '—',
                formatoFechaReporte(p.tiempo_envio_prometido),
                p.estado_marketplace || '—',
                p.estado,
                formatoFechaReporte(p.fecha_entrega),
                formatoFechaReporte(p.fecha_facturacion)
            ]
        }));

    }

    // ==========================================
    // CONSULTAR REPORTE
    // ==========================================

    async consultar(): Promise<void> {

        if (this.bloqueado || this.destruido) {

            return;

        }

        this.invalidarResultado();

        this.busy = true;


        try {

            const resultado =

                await this.servicio.consultar({

                    ...this.filtros

                });

            if (this.destruido) return;

            const resultadoOrdenado =
                this.ordenarResultado(resultado);

            this.prepararTabla(resultadoOrdenado);

            this.resultado = resultadoOrdenado;

        } catch (e) {

            if (this.destruido) return;

            const err = e as {

                message?: string

            };

            this.error = err.message ||

                'No fue posible consultar el reporte.';

        } finally {

            this.busy = false;

            if (!this.destruido) {

                this.cdr.detectChanges();

            }

        }

    }


    // ==========================================
    // EXPORTAR EXCEL
    // ==========================================

    async exportarExcel(): Promise<void> {

        if (!this.puedeExportar || !this.resultado) {

            return;

        }

        this.exportando = 'EXCEL';

        this.error = '';

        this.mensaje = '';


        try {

            await this.exportacion.exportarReporteExcel(

                this.resultado

            );

            this.mensaje =

                'Archivo Excel generado correctamente.';

        } catch (e) {

            this.error =

                (e as Error).message ||

                'No fue posible generar el Excel.';

        } finally {

            this.exportando = null;

            if (!this.destruido) {

                this.cdr.detectChanges();

            }

        }

    }


    // ==========================================
    // EXPORTAR PDF
    // ==========================================

    async exportarPDF(): Promise<void> {

        if (!this.puedeExportar || !this.resultado) {

            return;

        }

        this.exportando = 'PDF';

        this.error = '';

        this.mensaje = '';


        try {

            await this.pdf.descargar(

                this.resultado

            );

            this.mensaje =

                'Reporte PDF generado correctamente.';

        } catch (e) {

            this.error =

                (e as Error).message ||

                'No fue posible generar el PDF.';

        } finally {

            this.exportando = null;

            if (!this.destruido) {

                this.cdr.detectChanges();

            }

        }

    }
    // ==========================================
    // ORDENAR UNIDADES SEGUN CRITERIO DE FECHA
    // ==========================================

    private ordenarResultado(
        resultado: ResultadoReporte
    ): ResultadoReporte {

        if (
            (
                resultado.modulo !== 'VENTAS' &&
                resultado.modulo !== 'MOVIMIENTOS'
            ) ||
            resultado.filtros.modalidad !== 'UNIDADES'
        ) {

            return resultado;

        }

        const criterio = resultado.modulo === 'MOVIMIENTOS'
            ? 'VENTA'
            : resultado.filtros.criterioFecha;

        const direccion =
            this.ordenReporte === 'ASC' ? 1 : -1;

        const unidades = [...(resultado.unidades || [])];

        unidades.sort((a, b) => {

            const fechaA = criterio === 'ENTREGA'
                ? a.fecha_entrega
                : a.fecha_venta;

            const fechaB = criterio === 'ENTREGA'
                ? b.fecha_entrega
                : b.fecha_venta;

            const tiempoA = fechaA
                ? new Date(fechaA).getTime()
                : NaN;

            const tiempoB = fechaB
                ? new Date(fechaB).getTime()
                : NaN;

            // REGISTROS SIN FECHA AL FINAL

            const validaA = Number.isFinite(tiempoA);
            const validaB = Number.isFinite(tiempoB);

            if (!validaA && validaB) return 1;

            if (validaA && !validaB) return -1;

            // ORDENAR POR FECHA Y HORA

            if (
                validaA &&
                validaB &&
                tiempoA !== tiempoB
            ) {

                return (tiempoA - tiempoB) * direccion;

            }

            // DESEMPATE POR NUMERO DE VENTA

            return String(a.numero_operacion)
                .localeCompare(
                    String(b.numero_operacion),
                    'es',
                    { numeric: true }
                ) * direccion;

        });

        return {

            ...resultado,

            unidades: unidades.map((unidad, indice) => ({

                ...unidad,

                correlativo: indice + 1

            }))

        };

    }
    // ==========================================
    // ORDEN CRONOLOGICO
    // ==========================================

    ordenReporte: 'ASC' | 'DESC' = 'DESC';

    get permiteOrdenCronologico(): boolean {
        return true;
    }

}
