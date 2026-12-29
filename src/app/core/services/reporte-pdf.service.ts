
import { Injectable } from '@angular/core';

import { jsPDF } from 'jspdf';

import autoTable from 'jspdf-autotable';

import {
    totalAbonado,
    saldoVenta,
    estadoPago
} from '../models/venta.model';

import {
    ResultadoReporte,
    formatoFechaReporte,
    formatoImporte,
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
} from '../models/reporte.model';

import {
    total
} from '../models/movimiento.model';


type Color = [number, number, number];

type Fila = (string | number)[];


interface TablaReporte {

    encabezados: string[];

    filas: Fila[];

    columnas: Record<number, {
        cellWidth?: number;
        halign?: 'left' | 'center' | 'right';
        fillColor?: Color;
    }>;

    totales: {
        etiqueta: string;
        importe: string;
    }[];

}


@Injectable({
    providedIn: 'root'
})
export class ReportePdfService {


    // ==========================================
    // COLORES CORPORATIVOS
    // ==========================================

    private readonly rojo: Color =
        [200, 16, 46];

    private readonly negro: Color =
        [32, 32, 32];

    private readonly gris: Color =
        [242, 242, 242];

    private readonly plomo: Color =
        [105, 105, 105];


    // ==========================================
    // CARGAR LOGO CORPORATIVO
    // ==========================================

    private cargarLogo(): Promise<HTMLImageElement> {

        return new Promise((resolve, reject) => {

            const img = new Image();

            img.onload = () => resolve(img);

            img.onerror = () =>
                reject(new Error('Logo no disponible'));

            img.src = '/logo_charatec.png';

        });

    }


    // ==========================================
    // FORMATO DE NUMERO
    // ==========================================

    private numero(valor: number): string {

        return String(valor).padStart(6, '0');

    }


    // ==========================================
    // SUMAR IMPORTES
    // ==========================================

    private sumar(valores: number[]): number {

        return valores.reduce(

            (suma, valor) =>

                suma + Math.round(Number(valor) * 100),

            0

        ) / 100;

    }


    // ==========================================
    // TITULO DEL REPORTE
    // ==========================================

    private titulo(reporte: ResultadoReporte): string {
        if (reporte.filtros.modalidad === 'UNIDADES' && reporte.modulo === 'MOVIMIENTOS') return 'REPORTE DE MOVIMIENTOS POR UNIDAD';
        if (reporte.filtros.modalidad === 'UNIDADES' && (reporte.modulo === 'VENTAS' || reporte.modulo === 'PEDIDOS')) return 'REPORTE DE UNIDADES REGISTRADAS';

        switch (reporte.modulo) {

            case 'TODOS':
                return 'REPORTE CONSOLIDADO';
            case 'VENTAS':

                return 'REPORTE DE VENTAS Y SEPARACIONES';

            case 'MOVIMIENTOS':

                return 'REPORTE DE MOVIMIENTOS';

            case 'ABONOS':

                return 'REPORTE DE ABONOS';

            case 'PEDIDOS':

                return 'REPORTE DE PEDIDOS MARKETPLACE';

        }

    }


    // ==========================================
    // REPORTE DE VENTAS
    // ==========================================

    private tablaVentas(

        reporte: ResultadoReporte

    ): TablaReporte {

        const activas = reporte.ventas.filter(

            v => v.estado_entrega !== 'CANCELADO'

        );

        return {

            encabezados: [

                'N.º',

                'Fecha',

                'Canal / Tipo',

                'Cliente',

                'Responsable',

                'Total S/',

                'Abonado S/',

                'Saldo S/',

                'Pago',

                'Entrega'

            ],


            filas: reporte.ventas.map(v => [

                this.numero(v.numero),

                formatoFechaReporte(v.fecha_venta),

                `${v.canal}\n${v.tipo}`,

                `${v.nombres} ${v.apellidos}\n` +
                `${v.tipo_documento}: ${v.documento}`,

                v.responsable,

                formatoImporte(Number(v.total)),

                formatoImporte(totalAbonado(v)),

                v.estado_entrega === 'CANCELADO'

                    ? '—'

                    : formatoImporte(saldoVenta(v)),

                estadoPago(v),

                v.estado_entrega

            ]),


            columnas: {

                0: {
                    cellWidth: 15
                },

                1: {
                    cellWidth: 22
                },

                2: {
                    cellWidth: 31
                },

                3: {
                    cellWidth: 43
                },

                4: {
                    cellWidth: 32
                },

                5: {
                    cellWidth: 29,
                    halign: 'right'
                },

                6: {
                    cellWidth: 28,
                    halign: 'right'
                },

                7: {
                    cellWidth: 29,
                    halign: 'right',
                    fillColor: this.gris
                },

                8: {
                    cellWidth: 20,
                    halign: 'center'
                },

                9: {
                    cellWidth: 24,
                    halign: 'center'
                }

            },


            totales: [

                {

                    etiqueta: 'IMPORTE COMERCIAL',

                    importe: formatoImporte(

                        this.sumar(

                            activas.map(
                                v => Number(v.total)
                            )

                        )

                    )

                },

                {

                    etiqueta: 'TOTAL ABONADO',

                    importe: formatoImporte(

                        this.sumar(

                            activas.map(
                                v => totalAbonado(v)
                            )

                        )

                    )

                },

                {

                    etiqueta: 'SALDO PENDIENTE',

                    importe: formatoImporte(

                        this.sumar(

                            activas.map(
                                v => saldoVenta(v)
                            )

                        )

                    )

                }

            ]

        };

    }


    // ==========================================
    // REPORTE DE MOVIMIENTOS
    // ==========================================

    private tablaMovimientos(

        reporte: ResultadoReporte

    ): TablaReporte {

        const movimientos = reporte.movimientos;


        const totales = (['PEN', 'USD'] as const)

            .filter(moneda =>

                movimientos.some(

                    m => (m.moneda || 'USD') === moneda

                )

            )

            .map(moneda => ({

                etiqueta: `TOTAL MOVIMIENTOS ${moneda}`,

                importe: formatoImporte(

                    this.sumar(

                        movimientos

                            .filter(

                                m => (m.moneda || 'USD') === moneda

                            )

                            .map(m => total(m))

                    ),

                    moneda

                )

            }));


        return {

            encabezados: [

                'N.º',

                'Tipo',

                'Fecha de registro',

                'Emisor',

                'Receptor',

                'Responsable',

                'Unidades',

                'Moneda',

                'Importe',

                'Estado'

            ],


            filas: movimientos.map(m => [

                this.numero(m.numero),

                m.tipo,

                formatoFechaReporte(m.creado_at),

                m.emisor,

                m.receptor,

                m.responsable,

                (m.items || []).reduce(

                    (suma, i) => suma + i.cantidad,

                    0

                ),

                m.moneda || 'USD',

                formatoImporte(

                    total(m),

                    m.moneda || 'USD'

                ),

                m.recibido_at

                    ? 'RECIBIDO'

                    : 'PENDIENTE'

            ]),


            columnas: {

                0: {
                    cellWidth: 16
                },

                1: {
                    cellWidth: 23
                },

                2: {
                    cellWidth: 35
                },

                3: {
                    cellWidth: 36
                },

                4: {
                    cellWidth: 36
                },

                5: {
                    cellWidth: 33
                },

                6: {
                    cellWidth: 18,
                    halign: 'center'
                },

                7: {
                    cellWidth: 18,
                    halign: 'center'
                },

                8: {
                    cellWidth: 33,
                    halign: 'right',
                    fillColor: this.gris
                },

                9: {
                    cellWidth: 25,
                    halign: 'center'
                }

            },

            totales

        };

    }


    // ==========================================
    // REPORTE DE ABONOS
    // ==========================================

    private tablaAbonos(

        reporte: ResultadoReporte

    ): TablaReporte {

        return {

            encabezados: [

                'N.º venta',

                'Fecha y hora',

                'Canal',

                'Tipo',

                'Cliente',

                'Medio de pago',

                'N.º operación',

                'Monto S/'

            ],


            filas: reporte.abonos.map(a => [

                this.numero(a.numero_venta),

                formatoFechaReporte(a.creado_at),

                a.canal,

                a.tipo,

                a.cliente,

                a.medio_pago,

                a.numero_operacion || '—',

                formatoImporte(Number(a.monto))

            ]),


            columnas: {

                0: {
                    cellWidth: 20
                },

                1: {
                    cellWidth: 37
                },

                2: {
                    cellWidth: 33
                },

                3: {
                    cellWidth: 27
                },

                4: {
                    cellWidth: 49
                },

                5: {
                    cellWidth: 37
                },

                6: {
                    cellWidth: 38
                },

                7: {
                    cellWidth: 32,
                    halign: 'right',
                    fillColor: this.gris
                }

            },


            totales: [

                {

                    etiqueta: 'TOTAL ABONOS DEL PERIODO',

                    importe: formatoImporte(

                        this.sumar(

                            reporte.abonos.map(

                                a => Number(a.monto)

                            )

                        )

                    )

                }

            ]

        };

    }


    // ==========================================
    // OBTENER TABLA SEGUN MODULO
    // ==========================================

    // Fechas de compra y despacho: fecha local, sin hora si es medianoche.
    private fechaPedido(valor: string | null | undefined): string {
        if (!valor) return '—';
        if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return formatoFechaReporte(valor);
        const fecha = new Date(valor);
        if (!Number.isFinite(fecha.getTime())) return formatoFechaReporte(valor);
        const hora = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit',
            second: '2-digit', hourCycle: 'h23'
        }).format(fecha);
        const dia = new Intl.DateTimeFormat('es-PE', {
            timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric'
        }).format(fecha);
        return hora === '00:00:00' ? dia : `${dia} ${hora}`;
    }

    private tablaPedidos(reporte: ResultadoReporte): TablaReporte {
        const pedidos = (reporte.pedidos || []).filter(p => !p.eliminado);
        const activos = pedidos.filter(p => p.estado !== 'CANCELADO');
        const conocidos = activos.filter(p => p.precio_unitario != null);
        const ordenes = new Set(pedidos.map(p =>
            JSON.stringify([p.empresa, p.canal, p.numero_pedido])
        ));
        const unidades = pedidos.reduce((suma, p) => suma + Number(p.cantidad), 0);
        return {
            encabezados: [
                'Empresa / Plataforma', 'N.º pedido', 'Compra / Despacho',
                'SKU', 'Artículo', 'Cant.', 'Precio / Importe', 'Serie',
                'Estado', 'Entrega / Facturación'
            ],
            filas: pedidos.map(p => [
                `${p.empresa}\n${p.canal}`,
                String(p.numero_pedido),
                `C: ${this.fechaPedido(p.fecha_compra)}\nD: ${this.fechaPedido(p.tiempo_envio_prometido)}`,
                String(p.sku || '—'),
                p.articulo || '—',
                Number(p.cantidad),
                p.precio_unitario == null ? '—' :
                    `P: ${formatoImporte(Number(p.precio_unitario))}\nI: ${formatoImporte(Number(p.precio_unitario) * Number(p.cantidad))}`,
                String(p.serie || '—'),
                `${p.estado}\n${p.estado_marketplace || '—'}`,
                `E: ${formatoFechaReporte(p.fecha_entrega)}\nF: ${formatoFechaReporte(p.fecha_facturacion)}`
            ]),
            columnas: {
                0: { cellWidth: 27 },
                1: { cellWidth: 24 },
                2: { cellWidth: 28 },
                3: { cellWidth: 18 },
                4: { cellWidth: 56 },
                5: { cellWidth: 14, halign: 'center' },
                6: { cellWidth: 31, halign: 'right' },
                7: { cellWidth: 22 },
                8: { cellWidth: 24 },
                9: { cellWidth: 29 }
            },
            totales: [
                { etiqueta: 'PEDIDOS ÚNICOS', importe: String(ordenes.size) },
                { etiqueta: 'UNIDADES CONSULTADAS', importe: String(unidades) },
                ...(['PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FACTURADO', 'CANCELADO'] as const).map(estado => ({
                    etiqueta: `LÍNEAS ${estado}`,
                    importe: String(pedidos.filter(p => p.estado === estado).length)
                })),
                { etiqueta: 'LÍNEAS ACTIVAS SIN PRECIO*', importe: String(activos.length - conocidos.length) },
                { etiqueta: 'IMPORTE TOTAL CONOCIDO', importe: formatoImporte(this.sumar(conocidos.map(p => Number(p.precio_unitario) * Number(p.cantidad)))) }
            ]
        };
    }

    private tablaUnidades(reporte: ResultadoReporte): TablaReporte {
        const unidades = reporte.unidades || [];
        if (reporte.modulo === 'MOVIMIENTOS') {
            const anchos = [15, 24, 17, 22, 22, 21, 53, 30, 12, 13, 20, 24, 18];
            const columnas: TablaReporte['columnas'] = {};
            anchos.forEach((cellWidth, i) => {
                columnas[i] = { cellWidth, halign: i === 8 || i === 10 ? 'right' : 'left' };
            });
            return {
                encabezados: [...COLUMNAS_UNIDADES_MOVIMIENTO],
                filas: unidades.map(u => valoresUnidadMovimiento(u).map((valor, i) =>
                    i === 10 && typeof valor === 'number'
                        ? formatoImporte(valor, u.moneda || 'USD')
                        : valor
                )),
                columnas,
                totales: totalesUnidadesMovimiento(unidades).map(t => ({
                    etiqueta: `TOTAL MOVIMIENTOS ${t.moneda}`,
                    importe: formatoImporte(t.importe, t.moneda)
                }))
            };
        }
        const marketplace = reporte.modulo === 'PEDIDOS';
        const empresa = marketplace && reporte.filtros.canal === 'SAGA FALABELLA';
        const encabezados = marketplace ? [
            'N.º', 'SKU', 'Fecha de compra', 'N.º pedido',
            ...(empresa ? ['Empresa'] : []), 'Artículo', 'Serie', 'Fecha de envío', 'Estado'
        ] : [
            'N.º', 'N.º venta', 'Canal', 'Fecha de venta', 'Artículo',
            'Serie', 'Fecha de entrega', 'Estado de pago', 'Estado', 'Precio unitario S/'
        ];
        const filas: Fila[] = unidades.map(u => marketplace ? [
            u.correlativo, u.sku || '—', formatoFechaReporte(u.fecha_venta),
            String(u.numero_operacion), ...(empresa ? [u.empresa] : []),
            u.articulo, u.serie || '—', formatoFechaReporte(u.fecha_envio), u.estado
        ] : [
            u.correlativo, String(u.numero_operacion), u.canal,
            formatoFechaReporte(u.fecha_venta), u.articulo, u.serie || '—',
            formatoFechaReporte(u.fecha_entrega), u.estado_pago, u.estado,
            u.precio_unitario == null ? '—' : formatoImporte(u.precio_unitario)
        ]);
        const anchos = marketplace
            ? (empresa ? [10, 20, 25, 32, 27, 66, 33, 28, 22] : [10, 23, 28, 36, 85, 36, 30, 25])
            : [10, 17, 20, 22, 65, 31, 26, 24, 22, 26];
        const columnas: TablaReporte['columnas'] = {};
        anchos.forEach((cellWidth, i) => {
            columnas[i] = { cellWidth, halign: !marketplace && i === 9 ? 'right' : 'left' };
        });
        const activas = unidades.filter(u => u.estado !== 'CANCELADO');
        return {
            encabezados, filas, columnas, totales: [
                { etiqueta: 'UNIDADES CONSULTADAS', importe: String(unidades.length) },
                { etiqueta: 'UNIDADES NO CANCELADAS', importe: String(activas.length) },
                { etiqueta: 'UNIDADES SIN PRECIO (NO CANCELADAS)', importe: String(activas.filter(u => u.precio_unitario == null).length) },
                { etiqueta: 'IMPORTE TOTAL CONOCIDO', importe: formatoImporte(this.sumar(activas.filter(u => u.precio_unitario != null).map(u => Number(u.precio_unitario)))) }
            ]
        };
    }

    private tablaConsolidada(

        reporte: ResultadoReporte

    ): TablaReporte {


        const monetarias = [

            'Importe',

            'Abonado',

            'Saldo'

        ];


        const numericas = [

            'Unidades',

            ...monetarias

        ];


        const anchos: Record<string, number> = {

            'Módulo': 26,

            'N.º operación': 28,

            'Canal / emisor': 36,

            'Artículo': 76,

            'Cliente / receptor': 40,

            'Tipo': 19,

            'Fecha de operación': 27,

            'Fecha real': 27,

            'Estado': 23,

            'Unidades': 15,

            'Moneda': 15,

            'Importe': 22,

            'Abonado': 21,

            'Saldo': 21

        };


        const columnas: TablaReporte['columnas'] = {};


        COLUMNAS_CONSOLIDADO.forEach((titulo, i) => {

            columnas[i] = {

                cellWidth: anchos[titulo] || 20,

                halign: numericas.includes(titulo)

                    ? 'right'

                    : 'left'

            };

        });


        return {

            encabezados: COLUMNAS_CONSOLIDADO,

            filas: operacionesConsolidadas(reporte)

                .map(r => valoresConsolidado(r)

                    .map((valor, indice) => {

                        if (valor == null) return '—';

                        const titulo =
                            COLUMNAS_CONSOLIDADO[indice];

                        if (

                            typeof valor === 'number' &&

                            monetarias.includes(titulo)

                        ) {

                            return valor.toFixed(2);

                        }

                        return valor;

                    })

                ),

            columnas,

            totales: resumenConsolidado(reporte)

                .map(i => ({

                    etiqueta:

                        i.etiqueta +

                        (i.moneda ? ' ' + i.moneda : ''),

                    importe: textoIndicadorConsolidado(i)

                }))

        };

    }
    private obtenerTabla(

        reporte: ResultadoReporte

    ): TablaReporte {

        if (reporte.filtros.modalidad === 'UNIDADES' && (reporte.modulo === 'VENTAS' || reporte.modulo === 'PEDIDOS' || reporte.modulo === 'MOVIMIENTOS')) return this.tablaUnidades(reporte);

        switch (reporte.modulo) {

            case 'TODOS':
                return this.tablaConsolidada(reporte);
            case 'VENTAS':

                return this.tablaVentas(reporte);

            case 'MOVIMIENTOS':

                return this.tablaMovimientos(reporte);

            case 'ABONOS':

                return this.tablaAbonos(reporte);

            case 'PEDIDOS':

                return this.tablaPedidos(reporte);

        }

    }


    // ==========================================
    // GENERAR REPORTE PDF
    // ==========================================

    async descargar(

        reporte: ResultadoReporte

    ): Promise<void> {
        const esUnidades = reporte.filtros.modalidad === 'UNIDADES' &&
            (reporte.modulo === 'VENTAS' || reporte.modulo === 'PEDIDOS' || reporte.modulo === 'MOVIMIENTOS');
        if (esUnidades) {
            reporte = { ...reporte, cantidad: (reporte.unidades || []).length };
        } else if (reporte.modulo === 'PEDIDOS') {
            const pedidos = (reporte.pedidos || []).filter(p => !p.eliminado);
            reporte = { ...reporte, pedidos, cantidad: pedidos.length };
        }

        if (!reporte.cantidad) {

            throw new Error(

                'No existen registros para exportar.'

            );

        }


        const d = new jsPDF({

            orientation: 'landscape',

            unit: 'mm',

            format: reporte.modulo === 'TODOS'

                ? 'a3'

                : 'a4'

        });


        const anchoPagina =
            d.internal.pageSize.getWidth();

        const altoPagina =
            d.internal.pageSize.getHeight();

        const margen = 12;

        const derecha = anchoPagina - margen;

        const ancho = derecha - margen;

        const tabla = this.obtenerTabla(reporte);
        const sumaAnchos = Object.values(tabla.columnas)
            .reduce((acc, c) => acc + (c.cellWidth || 0), 0);
        if (sumaAnchos > 0) {
            for (const c of Object.values(tabla.columnas)) {
                if (c.cellWidth != null) c.cellWidth *= ancho / sumaAnchos;
            }
        }


        // Logo original, con proporción y tamaño de la constancia de venta.
        let logo: HTMLImageElement | null = null;
        try {
            logo = await this.cargarLogo();
            if (!logo.naturalWidth || !logo.naturalHeight) logo = null;
        } catch {
            console.warn('No se pudo cargar /logo_charatec.png');
        }

        const dibujarLogo = (compacto = false): void => {
            if (logo) {
                const proporcion = logo.naturalWidth / logo.naturalHeight;
                const w = Math.min(compacto ? 36 : 70, (compacto ? 12 : 38) * proporcion);
                d.addImage(logo, 'PNG', margen, compacto ? 5 : 5, w, w / proporcion);
            } else {
                d.setFont('helvetica', 'bold');
                d.setFontSize(compacto ? 12 : 24);
                d.setTextColor(...this.negro);
                d.text('CHARATEC', margen, compacto ? 12 : 22);
                if (!compacto) {
                    d.setFont('helvetica', 'normal');
                    d.setFontSize(8);
                    d.text('TECNOLOGÍA EN TUS MANOS', margen, 28);
                }
            }
        };
        dibujarLogo();

        const cabeceraContinuacion = (): void => {
            dibujarLogo(true);
            d.setFont('helvetica', 'bold');
            d.setFontSize(9);
            d.setTextColor(...this.rojo);
            d.text(this.titulo(reporte), derecha, 12, { align: 'right' });
        };

        // ======================================
        // TITULO SUPERIOR DERECHO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(15);

        d.setTextColor(...this.rojo);

        d.text(

            this.titulo(reporte),

            derecha,

            15,

            { align: 'right' }

        );


        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        d.setTextColor(...this.plomo);

        d.text(

            'Sistema interno de gestión comercial',

            derecha,

            22,

            { align: 'right' }

        );


        d.setFontSize(9);

        d.text(

            `Generado: ${formatoFechaReporte(reporte.generado_at)}`,

            derecha,

            28,

            { align: 'right' }

        );


        // ======================================
        // DIVISOR
        // ======================================

        d.setDrawColor(220);

        d.setLineWidth(0.25);

        d.line(

            margen,

            43,

            derecha,

            43

        );


        // ======================================
        // FILTROS DEL REPORTE
        // ======================================

        const filtros = reporte.filtros;

        const datosIzquierda = reporte.modulo === 'TODOS' ? [
            'Módulos: ventas, separaciones, Marketplace y movimientos',
            `Estado: ${filtros.estado || 'TODOS'}`,
            `Criterio: ${criterioConsolidado(filtros.criterioFecha)}`
        ] : reporte.modulo === 'PEDIDOS'
            ? [
                `Empresa: ${filtros.empresa || 'TODAS'}`,
                `Plataforma: ${filtros.canal || 'SAGA FALABELLA'}`,
                `Estado: ${filtros.estado || 'TODOS'}`,
                'Criterio: fecha de compra (Perú)'
            ] : [

                `Tipo: ${filtros.tipo || 'TODOS'}`,

                `Canal: ${reporte.modulo === 'MOVIMIENTOS'
                    ? 'No aplica'
                    : filtros.canal || 'TODOS'
                }`,

                `Estado: ${reporte.modulo === 'ABONOS'
                    ? 'No aplica'
                    : filtros.estado || 'TODOS'
                }`

            ];


        const datosDerecha = [

            `Desde: ${reporte.rango.desde

                ? formatoFechaReporte(
                    reporte.rango.desde
                )

                : 'Sin límite'
            }`,

            `Hasta: ${reporte.rango.hasta

                ? formatoFechaReporte(
                    reporte.rango.hasta
                )

                : 'Sin límite'
            }`,

            `${esUnidades ? 'Unidades encontradas' : reporte.modulo === 'PEDIDOS' ? 'Líneas de pedido' : 'Registros encontrados'}: ${reporte.cantidad}`

        ];


        if (reporte.modulo === 'MOVIMIENTOS') {

            datosIzquierda.push(

                `Receptor: ${filtros.receptor || 'TODOS'}`

            );

        }


        d.setFontSize(9);

        d.setTextColor(...this.negro);

        let yIzquierda = 50;

        let yDerecha = 50;


        for (const dato of datosIzquierda) {

            const lineas = d.splitTextToSize(

                dato,

                ancho / 2 - 8

            ) as string[];

            d.text(

                lineas,

                margen,

                yIzquierda

            );

            yIzquierda += lineas.length * 5;

        }


        for (const dato of datosDerecha) {

            d.text(

                dato,

                derecha,

                yDerecha,

                { align: 'right' }

            );

            yDerecha += 5;

        }


        // ======================================
        // TABLA PRINCIPAL
        // ======================================

        autoTable(d, {

            startY: Math.max(

                yIzquierda,

                yDerecha

            ) + 4,


            head: [
                tabla.encabezados
            ],


            body: tabla.filas,


            theme: 'striped',


            headStyles: {

                fillColor: this.negro,

                textColor: [255, 255, 255],

                fontStyle: 'bold',

                fontSize: 8.5,

                cellPadding: 1.8

            },


            styles: {

                font: 'helvetica',

                fontSize: 8,

                cellPadding: 2,

                overflow: 'linebreak',

                valign: 'middle',

                textColor: this.negro,

                lineColor: [220, 220, 220],

                lineWidth: {
                    bottom: 0.2
                }

            },


            alternateRowStyles: {

                fillColor: this.gris

            },


            columnStyles: tabla.columnas,


            rowPageBreak: 'avoid',

            showHead: 'everyPage',


            margin: {

                top: 22,

                left: margen,

                right: margen,

                bottom: 20

            },


            didDrawPage: () => {
                if (d.getCurrentPageInfo().pageNumber > 1) cabeceraContinuacion();
            }

        });


        let y = (

            d as unknown as {

                lastAutoTable: {

                    finalY: number

                }

            }

        ).lastAutoTable.finalY + 6;


        // Resumen compacto: dos columnas de indicadores y total destacado.
        const nota = reporte.modulo === 'TODOS' ? 'Cada fila Marketplace es una línea; el resumen cuenta pedidos únicos. Importes comerciales conocidos sin cancelados. Abonos y saldos directos acumulados. Movimientos separados, sin conversión de moneda.' : esUnidades && reporte.modulo === 'MOVIMIENTOS' ? 'Cada fila representa una unidad. Series pendientes con guion. Importes separados por moneda, sin conversión.' : esUnidades ? 'Cada fila representa una unidad. Las series y fechas no registradas se muestran con un guion. El importe conocido excluye cancelados y unidades sin precio. El estado de pago corresponde a la venta completa.' : reporte.modulo === 'VENTAS'
            ? 'Los totales excluyen operaciones canceladas. Los abonos corresponden al acumulado de las ventas seleccionadas.'
            : reporte.modulo === 'MOVIMIENTOS'
                ? 'Los importes se presentan por moneda. No se realiza conversión entre soles y dólares.'
                : reporte.modulo === 'PEDIDOS'
                    ? 'Periodo por fecha de compra. C: compra; D: despacho prometido; P: precio unitario; I: importe; E: entrega; F: facturación. Importes en PEN. *Sin precio: líneas no canceladas. Total conocido excluye cancelados y precios ausentes; unidades incluyen todos los estados consultados.'
                    : 'El importe corresponde a los abonos registrados durante el periodo seleccionado.';

        const esPedidos = reporte.modulo === 'PEDIDOS' || reporte.modulo === 'TODOS' || (esUnidades && reporte.modulo !== 'MOVIMIENTOS');
        const indicadores = esPedidos ? tabla.totales.slice(0, -1) : [];
        const importes = esPedidos ? tabla.totales.slice(-1) : tabla.totales;
        const altoFila = 7;
        const separacion = 3;
        const mitad = (ancho - separacion) / 2;
        d.setFont('helvetica', 'normal');
        d.setFontSize(8);
        const notas = d.splitTextToSize(nota, ancho) as string[];
        const altura = 8 + Math.ceil(indicadores.length / 2) * altoFila
            + importes.length * altoFila + 6 + notas.length * 4;
        if (y + altura > altoPagina - 20) {
            d.addPage();
            cabeceraContinuacion();
            y = 23;
        }
        d.setFont('helvetica', 'bold');
        d.setFontSize(10);
        d.setTextColor(...this.negro);
        d.text('RESUMEN DEL REPORTE', margen, y + 3);
        y += 8;

        indicadores.forEach((t, i) => {
            const x = margen + (i % 2) * (mitad + separacion);
            const yy = y + Math.floor(i / 2) * altoFila;
            d.setFillColor(...this.gris);
            d.rect(x, yy, mitad, altoFila - 0.5, 'F');
            d.setFontSize(8.5);
            d.setTextColor(...this.negro);
            d.text(t.etiqueta, x + 3, yy + 4.5);
            d.text(t.importe, x + mitad - 3, yy + 4.5, { align: 'right' });
        });
        y += Math.ceil(indicadores.length / 2) * altoFila;

        importes.forEach((t, i) => {
            // En movimientos no destacar una moneda por encima de la otra.
            const destacado = reporte.modulo !== 'MOVIMIENTOS' && reporte.modulo !== 'TODOS' && i === importes.length - 1;
            d.setFillColor(...(destacado ? this.rojo : this.gris));
            d.rect(margen, y, ancho, altoFila, 'F');
            d.setFont('helvetica', 'bold');
            d.setFontSize(destacado ? 10 : 9);
            d.setTextColor(...(destacado ? [255, 255, 255] as Color : this.negro));
            d.text(t.etiqueta, margen + 3, y + 4.7);
            d.text(t.importe, derecha - 3, y + 4.7, { align: 'right' });
            y += altoFila;
        });
        y += 6;
        d.setFont('helvetica', 'normal');
        d.setFontSize(8);
        d.setTextColor(...this.plomo);
        d.text(notas, margen, y);

        // ======================================
        // PIE DE PAGINA
        // ======================================

        const paginas = d.getNumberOfPages();


        for (let p = 1; p <= paginas; p++) {

            d.setPage(p);


            d.setDrawColor(210);

            d.setLineWidth(0.25);


            d.line(

                margen,

                altoPagina - 13,

                derecha,

                altoPagina - 13

            );


            d.setFont('helvetica', 'normal');

            d.setFontSize(8);

            d.setTextColor(...this.plomo);


            d.text(

                'Documento confidencial de uso administrativo interno.',

                margen,

                altoPagina - 8

            );


            d.text(

                `Página ${p} de ${paginas}`,

                derecha,

                altoPagina - 8,

                { align: 'right' }

            );

        }


        // ======================================
        // DESCARGAR REPORTE
        // ======================================

        d.save(

            `CHARATEC_REPORTE_${reporte.modulo}${esUnidades ? '_' + (reporte.filtros.canal || 'TODOS').replace(/[^a-zA-Z0-9]+/g, '_') + '_UNIDADES' : ''}_${fechaActualPeru()}.pdf`

        );

    }

}
