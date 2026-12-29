
import { Injectable } from '@angular/core';

import * as ExcelJS from 'exceljs';

import { saveAs } from 'file-saver';

import {
    Venta,
    totalAbonado,
    saldoVenta,
    estadoPago,
    importeItem
} from '../models/venta.model';

import {
    DataGeneral,
    OpcionesExportacion,
    ResultadoReporte,
    MovimientoReporte,
    formatoFechaReporte,
    fechaActualPeru,
    COLUMNAS_CONSOLIDADO,
    COLUMNAS_UNIDADES_MOVIMIENTO,
    valoresUnidadMovimiento,
    totalesUnidadesMovimiento,
    operacionesConsolidadas,
    valoresConsolidado,
    resumenConsolidado,
    criterioConsolidado
} from '../models/reporte.model';

import { total } from '../models/movimiento.model';


// ==========================================
// MODELO INTERNO DE HOJAS
// ==========================================

type Celda = string | number | null;

interface ColumnaExcel {

    titulo: string;

    ancho: number;

    monetaria?: boolean;

}

interface HojaExportacion {

    nombre: string;

    columnas: ColumnaExcel[];

    filas: Celda[][];

    totales?: Celda[];

}


@Injectable({
    providedIn: 'root'
})
export class ExportacionService {


    // ==========================================
    // COLORES CORPORATIVOS
    // ==========================================

    private readonly negro = 'FF252525';

    private readonly rojo = 'FFC8102E';

    private readonly gris = 'FFF2F2F2';

    private readonly blanco = 'FFFFFFFF';

    private readonly borde = 'FFDDDDDD';


    // ==========================================
    // FORMATO DE NUMERACION
    // ==========================================

    private numero(valor: number): string {

        return String(valor).padStart(6, '0');

    }


    // ==========================================
    // REDONDEAR IMPORTES
    // ==========================================

    private redondear(valor: number): number {

        return Math.round(Number(valor) * 100) / 100;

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
    // HOJA DE VENTAS
    // ==========================================

    private hojaVentas(
        ventas: Venta[]
    ): HojaExportacion {

        const activas = ventas.filter(

            v => v.estado_entrega !== 'CANCELADO'

        );

        return {

            nombre: 'Ventas',

            columnas: [

                { titulo: 'N.º', ancho: 12 },

                { titulo: 'Fecha de venta', ancho: 18 },

                { titulo: 'Fecha de entrega', ancho: 18 },

                { titulo: 'Canal', ancho: 24 },

                { titulo: 'Tipo', ancho: 18 },

                { titulo: 'Responsable', ancho: 35 },

                { titulo: 'Número de orden', ancho: 25 },

                { titulo: 'WhatsApp', ancho: 35 },

                { titulo: 'Cliente', ancho: 38 },

                { titulo: 'Documento', ancho: 20 },

                { titulo: 'Celular', ancho: 18 },

                { titulo: 'Moneda', ancho: 12 },

                {
                    titulo: 'Total venta',
                    ancho: 20,
                    monetaria: true
                },

                {
                    titulo: 'Total abonado',
                    ancho: 20,
                    monetaria: true
                },

                {
                    titulo: 'Saldo pendiente',
                    ancho: 20,
                    monetaria: true
                },

                { titulo: 'Estado de pago', ancho: 20 },

                { titulo: 'Estado de entrega', ancho: 22 },

                { titulo: 'Observaciones', ancho: 50 }

            ],

            filas: ventas.map(v => [

                this.numero(v.numero),

                formatoFechaReporte(v.fecha_venta),

                formatoFechaReporte(v.fecha_entrega),

                v.canal,

                v.tipo,

                v.responsable,

                v.numero_orden || '',

                v.canal_whatsapp || '',

                `${v.nombres} ${v.apellidos}`,

                `${v.tipo_documento}: ${v.documento}`,

                v.celular || '',

                'PEN',

                Number(v.total),

                totalAbonado(v),

                v.estado_entrega === 'CANCELADO'
                    ? null
                    : saldoVenta(v),

                estadoPago(v),

                v.estado_entrega,

                v.observaciones || ''

            ]),

            totales: [

                'TOTAL NO CANCELADO',

                '', '', '', '', '',

                '', '', '', '', '',

                'PEN',

                this.sumar(
                    activas.map(v => Number(v.total))
                ),

                this.sumar(
                    activas.map(v => totalAbonado(v))
                ),

                this.sumar(
                    activas.map(v => saldoVenta(v))
                ),

                '', '', ''

            ]

        };

    }


    // ==========================================
    // HOJA DE PRODUCTOS
    // ==========================================

    private hojaProductos(
        productos: DataGeneral['productos']
    ): HojaExportacion {

        return {

            nombre: 'Productos',

            columnas: [

                { titulo: 'N.º de venta', ancho: 16 },

                { titulo: 'Fecha', ancho: 18 },

                { titulo: 'Canal', ancho: 24 },

                { titulo: 'Producto', ancho: 65 },

                { titulo: 'Cantidad', ancho: 14 },

                {
                    titulo: 'Precio unitario S/',
                    ancho: 22,
                    monetaria: true
                },

                {
                    titulo: 'Importe S/',
                    ancho: 22,
                    monetaria: true
                }

            ],

            filas: productos.map(p => [

                this.numero(p.numero_venta),

                formatoFechaReporte(p.fecha_venta),

                p.canal,

                p.nombre,

                Number(p.cantidad),

                Number(p.precio),

                importeItem(p)

            ])

        };

    }


    // ==========================================
    // HOJA DE ABONOS
    // ==========================================

    private hojaAbonos(
        abonos: DataGeneral['abonos']
    ): HojaExportacion {

        return {

            nombre: 'Abonos',

            columnas: [

                { titulo: 'N.º de venta', ancho: 16 },

                { titulo: 'Fecha y hora', ancho: 26 },

                { titulo: 'Canal', ancho: 24 },

                { titulo: 'Tipo', ancho: 18 },

                { titulo: 'Cliente', ancho: 38 },

                { titulo: 'Medio de pago', ancho: 22 },

                { titulo: 'N.º de operación', ancho: 25 },

                {
                    titulo: 'Monto S/',
                    ancho: 20,
                    monetaria: true
                }

            ],

            filas: abonos.map(a => [

                this.numero(a.numero_venta),

                formatoFechaReporte(a.creado_at),

                a.canal,

                a.tipo,

                a.cliente,

                a.medio_pago,

                a.numero_operacion || '',

                Number(a.monto)

            ]),

            totales: [

                'TOTAL ABONADO',

                '', '', '', '', '', '',

                this.sumar(
                    abonos.map(a => Number(a.monto))
                )

            ]

        };

    }


    // ==========================================
    // HOJA DE MOVIMIENTOS
    // ==========================================

    private hojaMovimientos(

        movimientos: MovimientoReporte[]

    ): HojaExportacion {

        return {

            nombre: 'Movimientos',

            columnas: [

                { titulo: 'N.º', ancho: 12 },

                { titulo: 'Tipo', ancho: 18 },

                { titulo: 'Fecha de registro', ancho: 27 },

                { titulo: 'Fecha de recepción', ancho: 27 },

                { titulo: 'Emisor', ancho: 35 },

                { titulo: 'Receptor', ancho: 35 },

                { titulo: 'Responsable', ancho: 28 },

                { titulo: 'Recibido por', ancho: 28 },

                { titulo: 'Estado', ancho: 18 },

                { titulo: 'Moneda', ancho: 12 },

                {
                    titulo: 'Importe',
                    ancho: 22,
                    monetaria: true
                },

                { titulo: 'Observaciones', ancho: 50 },

                {
                    titulo: 'Observaciones recepción',
                    ancho: 50
                }

            ],

            filas: movimientos.map(m => [

                this.numero(m.numero),

                m.tipo,

                formatoFechaReporte(m.creado_at),

                formatoFechaReporte(m.recibido_at),

                m.emisor,

                m.receptor,

                m.responsable,

                m.recibido_por || '',

                m.recibido_at
                    ? 'RECIBIDO'
                    : 'PENDIENTE',

                m.moneda || 'USD',

                total(m),

                m.observaciones || '',

                m.observacion_recepcion || ''

            ])

        };

    }


    // ==========================================
    // HOJA DE EQUIPOS Y NUMEROS DE SERIE
    // ==========================================

    private hojaEquipos(

        movimientos: MovimientoReporte[]

    ): HojaExportacion {

        const filas: Celda[][] = [];

        for (const m of movimientos) {

            for (const item of m.items || []) {

                filas.push([

                    this.numero(m.numero),

                    formatoFechaReporte(m.creado_at),

                    m.tipo,

                    m.emisor,

                    m.receptor,

                    item.nombre,

                    (item.series || []).join(', '),

                    Number(item.cantidad),

                    m.moneda || 'USD',

                    Number(item.precio),

                    this.redondear(
                        Number(item.precio)
                        * Number(item.cantidad)
                    )

                ]);

            }

        }

        return {

            nombre: 'Equipos y series',

            columnas: [

                { titulo: 'N.º movimiento', ancho: 18 },

                { titulo: 'Fecha de registro', ancho: 26 },

                { titulo: 'Tipo', ancho: 18 },

                { titulo: 'Emisor', ancho: 30 },

                { titulo: 'Receptor', ancho: 30 },

                { titulo: 'Equipo', ancho: 60 },

                { titulo: 'Números de serie', ancho: 45 },

                { titulo: 'Cantidad', ancho: 14 },

                { titulo: 'Moneda', ancho: 12 },

                {
                    titulo: 'Precio unitario',
                    ancho: 20,
                    monetaria: true
                },

                {
                    titulo: 'Importe',
                    ancho: 20,
                    monetaria: true
                }

            ],

            filas

        };

    }


    // ==========================================
    // HOJA DE CLIENTES
    // ==========================================

    private hojaClientes(

        ventas: Venta[]

    ): HojaExportacion {

        const clientes = new Map<string, Venta>();

        for (const v of ventas) {

            const clave =

                `${v.tipo_documento}:${v.documento}`;

            const anterior = clientes.get(clave);

            if (

                !anterior ||

                v.creado_at > anterior.creado_at

            ) {

                clientes.set(clave, v);

            }

        }

        return {

            nombre: 'Clientes',

            columnas: [

                { titulo: 'Nombres', ancho: 30 },

                { titulo: 'Apellidos', ancho: 30 },

                { titulo: 'Tipo documento', ancho: 20 },

                { titulo: 'Documento', ancho: 20 },

                { titulo: 'Celular', ancho: 18 },

                { titulo: 'Correo', ancho: 40 },

                { titulo: 'Último canal registrado', ancho: 30 }

            ],

            filas: Array.from(clientes.values()).map(v => [

                v.nombres,

                v.apellidos,

                v.tipo_documento,

                v.documento,

                v.celular || '',

                v.correo || '',

                v.canal

            ])

        };

    }


    // ==========================================
    // HOJA DE PEDIDOS MARKETPLACE
    // ==========================================

    private hojaPedidos(pedidos: NonNullable<ResultadoReporte['pedidos']>): HojaExportacion {

        pedidos = pedidos.filter(p => !p.eliminado);
        return {
            nombre: 'Pedidos Marketplace',
            columnas: [
                { titulo: 'Empresa', ancho: 30 },
                { titulo: 'Plataforma', ancho: 24 },
                { titulo: 'Item ID', ancho: 25 },
                { titulo: 'Orden ID', ancho: 25 },
                { titulo: 'Número de pedido', ancho: 25 },
                { titulo: 'SKU', ancho: 24 },
                { titulo: 'Artículo', ancho: 65 },
                { titulo: 'Cantidad', ancho: 14 },
                { titulo: 'Precio unitario S/', ancho: 22, monetaria: true },
                { titulo: 'Importe S/', ancho: 22, monetaria: true },
                { titulo: 'Número de serie', ancho: 28 },
                { titulo: 'Fecha de compra', ancho: 26 },
                { titulo: 'Fecha límite de despacho', ancho: 29 },
                { titulo: 'Estado plataforma', ancho: 28 },
                { titulo: 'Estado interno', ancho: 22 },
                { titulo: 'Fecha de entrega', ancho: 26 },
                { titulo: 'Fecha de facturación', ancho: 26 },
                { titulo: 'Número de comprobante', ancho: 29 },
                { titulo: 'Observaciones', ancho: 50 }
            ],
            filas: pedidos.map(p => [
                p.empresa,
                p.canal,
                String(p.item_id ?? ''),
                String(p.orden_id ?? ''),
                String(p.numero_pedido ?? ''),
                String(p.sku ?? ''),
                p.articulo || '',
                Number(p.cantidad),
                p.precio_unitario == null ? null : Number(p.precio_unitario),
                p.precio_unitario == null ? null : this.redondear(Number(p.precio_unitario) * Number(p.cantidad)),
                String(p.serie ?? ''),
                p.fecha_compra ? formatoFechaReporte(p.fecha_compra) : '',
                p.tiempo_envio_prometido ? formatoFechaReporte(p.tiempo_envio_prometido) : '',
                p.estado_marketplace || '',
                p.estado,
                p.fecha_entrega ? formatoFechaReporte(p.fecha_entrega) : '',
                p.fecha_facturacion ? formatoFechaReporte(p.fecha_facturacion) : '',
                String(p.numero_comprobante ?? ''),
                p.observaciones || ''
            ])
        };
    }


    // ==========================================
    // HOJA DE RESUMEN DEL REPORTE
    // ==========================================

    private hojaUnidades(reporte: ResultadoReporte): HojaExportacion {
        const unidades = reporte.unidades || [];
        if (reporte.modulo === 'MOVIMIENTOS') {
            const anchos = [18, 26, 18, 28, 28, 25, 75, 30, 12, 12, 20, 26, 18];
            return {
                nombre: 'Unidades',
                columnas: COLUMNAS_UNIDADES_MOVIMIENTO.map((titulo, i) => ({
                    titulo, ancho: anchos[i], monetaria: i === 10
                })),
                filas: unidades.map(valoresUnidadMovimiento)
            };
        }
        const marketplace = reporte.modulo === 'PEDIDOS';
        const empresa = marketplace && reporte.filtros.canal === 'SAGA FALABELLA';
        const fecha = (v: string | null) => v ? formatoFechaReporte(v) : '';
        const columnas: ColumnaExcel[] = marketplace ? [
            { titulo: 'N.º', ancho: 10 },
            { titulo: 'SKU', ancho: 18 },
            { titulo: 'Fecha de compra', ancho: 26 },
            { titulo: 'N.º pedido', ancho: 26 },
            ...(empresa ? [{ titulo: 'Empresa', ancho: 30 }] : []),
            { titulo: 'Artículo', ancho: 85 },
            { titulo: 'Serie', ancho: 30 },
            { titulo: 'Fecha de envío', ancho: 26 },
            { titulo: 'Estado', ancho: 18 }
        ] : [
            { titulo: 'N.º', ancho: 10 },
            { titulo: 'N.º venta', ancho: 16 },
            { titulo: 'Canal', ancho: 20 },
            { titulo: 'Fecha de venta', ancho: 20 },
            { titulo: 'Artículo', ancho: 85 },
            { titulo: 'Serie', ancho: 30 },
            { titulo: 'Fecha de entrega', ancho: 26 },
            { titulo: 'Estado de pago', ancho: 20 },
            { titulo: 'Estado', ancho: 18 },
            { titulo: 'Precio unitario S/', ancho: 22, monetaria: true }
        ];
        const filas: Celda[][] = unidades.map(u => marketplace ? [
            u.correlativo, String(u.sku || ''), fecha(u.fecha_venta),
            String(u.numero_operacion), ...(empresa ? [u.empresa] : []),
            u.articulo, String(u.serie || ''), fecha(u.fecha_envio), u.estado
        ] : [
            u.correlativo, String(u.numero_operacion), u.canal,
            fecha(u.fecha_venta), u.articulo, String(u.serie || ''),
            fecha(u.fecha_entrega), u.estado_pago, u.estado, u.precio_unitario
        ]);
        const activas = unidades.filter(u => u.estado !== 'CANCELADO');
        const totales: Celda[] = columnas.map(() => '');
        totales[0] = 'TOTAL';
        if (!marketplace) totales[totales.length - 1] = this.sumar(activas.filter(u => u.precio_unitario != null).map(u => Number(u.precio_unitario)));
        return { nombre: 'Unidades', columnas, filas, ...(!marketplace ? { totales } : {}) };
    }

    private hojaResumen(

        reporte: ResultadoReporte

    ): HojaExportacion {

        const filas: Celda[][] = [

            ['Módulo', reporte.modulo],

            ['Periodo', reporte.filtros.periodo],

            ['Desde', reporte.rango.desde || 'Sin límite'],

            ['Hasta', reporte.rango.hasta || 'Sin límite'],

            ['Tipo', reporte.filtros.tipo || 'TODOS'],

            ['Canal', reporte.filtros.canal || 'TODOS'],

            ['Estado', reporte.filtros.estado || 'TODOS'],

            ['Registros', reporte.cantidad],

            [
                'Fecha de generación',

                formatoFechaReporte(
                    reporte.generado_at
                )
            ]

        ];


        if (reporte.filtros.modalidad === 'UNIDADES' && reporte.modulo === 'MOVIMIENTOS') {
            filas[5] = ['Receptor', reporte.filtros.receptor || 'TODOS'];
            filas[7] = ['Unidades consultadas', (reporte.unidades || []).length];
            filas.push(['Métrica', 'Unidades registradas'], ['Movimientos consultados', reporte.movimientos.length]);
            for (const t of totalesUnidadesMovimiento(reporte.unidades || [])) {
                filas.push([`Importe total ${t.moneda}`, t.importe]);
            }
            return { nombre: 'Resumen', columnas: [{ titulo: 'Concepto', ancho: 55 }, { titulo: 'Valor', ancho: 45 }], filas };
        }

        if (reporte.filtros.modalidad === 'UNIDADES' &&
            (reporte.modulo === 'VENTAS' || reporte.modulo === 'PEDIDOS')) {
            const unidades = reporte.unidades || [];
            const activas = unidades.filter(u => u.estado !== 'CANCELADO');
            if (reporte.modulo === 'PEDIDOS') {
                filas.splice(4, 2,
                    ['Empresa', reporte.filtros.empresa || 'TODAS'],
                    ['Plataforma', reporte.filtros.canal || 'SAGA FALABELLA']);
            }
            filas[7] = ['Unidades consultadas', unidades.length];
            filas.push(
                ['Métrica', 'Unidades registradas'],
                ['Unidades no canceladas', activas.length],
                ['Unidades canceladas', unidades.length - activas.length],
                ['Unidades no canceladas sin precio', activas.filter(u => u.precio_unitario == null).length],
                ['Importe total conocido PEN (no cancelados)', this.sumar(activas.filter(u => u.precio_unitario != null).map(u => Number(u.precio_unitario)))]
            );
            return { nombre: 'Resumen', columnas: [{ titulo: 'Concepto', ancho: 55 }, { titulo: 'Valor', ancho: 45 }], filas };
        }

        if (reporte.modulo === 'PEDIDOS') {
            const pedidos = (reporte.pedidos || []).filter(p => !p.eliminado);
            // Sustituir los criterios que no aplican a Marketplace.
            filas.splice(4, 4,
                ['Empresa', reporte.filtros.empresa || 'TODAS'],
                ['Plataforma', reporte.filtros.canal || 'SAGA FALABELLA'],
                ['Estado', reporte.filtros.estado || 'TODOS'],
                ['Líneas de pedido', pedidos.length]
            );
            const activos = pedidos.filter(p => p.estado !== 'CANCELADO');
            const conocidos = activos.filter(p => p.precio_unitario != null);
            filas.push(
                ['Importe total conocido PEN (no cancelados)', this.sumar(conocidos.map(p => Number(p.precio_unitario) * Number(p.cantidad)))],
                ['Líneas no canceladas sin precio', activos.length - conocidos.length]
            );
            const ordenes = new Set(pedidos.map(p =>
                JSON.stringify([p.empresa, p.canal, p.numero_pedido])
            ));
            filas.push(
                ['Criterio de fecha', 'Fecha de compra (Perú)'],
                ['Pedidos únicos', ordenes.size],
                ['Unidades (todos los estados consultados)', pedidos.reduce((suma, p) => suma + Number(p.cantidad), 0)]
            );
            for (const estado of ['PENDIENTE', 'ENVIADO', 'ENTREGADO', 'FACTURADO', 'CANCELADO']) {
                filas.push([`Líneas ${estado}`, pedidos.filter(p => p.estado === estado).length]);
            }
        }


        if (reporte.modulo === 'VENTAS') {

            const ventas = reporte.ventas.filter(

                v => v.estado_entrega !== 'CANCELADO'

            );

            filas.push(

                [
                    'Importe comercial PEN',

                    this.sumar(
                        ventas.map(v => Number(v.total))
                    )
                ],

                [
                    'Abonos acumulados PEN',

                    this.sumar(
                        ventas.map(v => totalAbonado(v))
                    )
                ],

                [
                    'Saldo pendiente PEN',

                    this.sumar(
                        ventas.map(v => saldoVenta(v))
                    )
                ]

            );

        }


        if (reporte.modulo === 'MOVIMIENTOS') {

            filas.splice(5, 1, ['Receptor', reporte.filtros.receptor || 'TODOS']);

            for (const moneda of ['PEN', 'USD']) {

                filas.push([

                    `Total movimientos ${moneda}`,

                    this.sumar(

                        reporte.movimientos

                            .filter(
                                m => (m.moneda || 'USD') === moneda
                            )

                            .map(m => total(m))

                    )

                ]);

            }

        }


        if (reporte.modulo === 'ABONOS') {

            filas.push([

                'Pagos del periodo PEN',

                this.sumar(

                    reporte.abonos.map(
                        a => Number(a.monto)
                    )

                )

            ]);

        }


        return {

            nombre: 'Resumen',

            columnas: [

                { titulo: 'Concepto', ancho: 38 },

                { titulo: 'Valor', ancho: 45 }

            ],

            filas

        };

    }


    // ==========================================
    // CONSTRUIR HOJA EXCEL
    // ==========================================

    private crearHoja(

        libro: ExcelJS.Workbook,

        datos: HojaExportacion

    ): void {

        const hoja = libro.addWorksheet(
            datos.nombre
        );

        const cantidad = datos.columnas.length;


        // CONFIGURACION DE COLUMNAS

        hoja.columns = datos.columnas.map(c => ({

            width: c.ancho

        }));


        // TITULO CORPORATIVO

        hoja.mergeCells(1, 1, 1, cantidad);

        const titulo = hoja.getCell('A1');

        titulo.value =
            `CHARATEC | ${datos.nombre.toUpperCase()}`;

        titulo.font = {

            name: 'Calibri',

            bold: true,

            size: 17,

            color: { argb: this.blanco }

        };

        titulo.fill = {

            type: 'pattern',

            pattern: 'solid',

            fgColor: { argb: this.negro }

        };

        titulo.alignment = {

            vertical: 'middle',

            horizontal: 'left'

        };

        hoja.getRow(1).height = 34;


        // FECHA DE GENERACION

        hoja.mergeCells(2, 1, 2, cantidad);

        hoja.getCell('A2').value =

            `Exportación generada: ${fechaActualPeru()}`;

        hoja.getCell('A2').font = {

            name: 'Calibri',

            size: 10,

            color: { argb: 'FF777777' }

        };

        hoja.getRow(2).height = 22;


        // ENCABEZADOS

        const encabezado = hoja.getRow(4);

        encabezado.values =

            datos.columnas.map(c => c.titulo);

        encabezado.height = 25;


        encabezado.eachCell(cell => {

            cell.font = {

                name: 'Calibri',

                bold: true,

                color: { argb: this.blanco },

                size: 11

            };

            cell.fill = {

                type: 'pattern',

                pattern: 'solid',

                fgColor: { argb: this.negro }

            };

            cell.alignment = {

                vertical: 'middle',

                horizontal: 'center',

                wrapText: true

            };

        });


        // FILAS DE INFORMACION

        datos.filas.forEach((valores, indice) => {

            const fila = hoja.addRow(valores);

            fila.height = 23;

            for (
                let c = 1;
                c <= cantidad;
                c++
            ) {

                const cell = fila.getCell(c);

                const columna = datos.columnas[c - 1];

                cell.font = {

                    name: 'Calibri',

                    size: 11,

                    color: { argb: this.negro }

                };

                cell.fill = {

                    type: 'pattern',

                    pattern: 'solid',

                    fgColor: {

                        argb: indice % 2 === 0

                            ? this.blanco

                            : this.gris

                    }

                };

                cell.border = {

                    bottom: {

                        style: 'thin',

                        color: { argb: this.borde }

                    }

                };

                const textoLargo = [

                    'Artículo',

                    'Cliente / receptor'

                ].includes(columna.titulo);


                cell.alignment = {

                    vertical: 'middle',

                    horizontal:

                        typeof cell.value === 'number'

                            ? 'right'

                            : 'left',

                    wrapText: textoLargo

                };


                if (textoLargo && typeof cell.value === 'string') {

                    const lineas = Math.ceil(

                        cell.value.length /

                        Math.max(1, columna.ancho - 6)

                    );

                    fila.height = Math.min(

                        400,

                        Math.max(

                            fila.height || 23,

                            lineas * 15 + 8

                        )

                    );

                }


                if (columna.monetaria) {

                    cell.numFmt = '#,##0.00';

                }

            }

        });


        // FILTROS Y ENCABEZADOS FIJOS

        hoja.autoFilter = {

            from: {
                row: 4,
                column: 1
            },

            to: {
                row: Math.max(4, hoja.rowCount),
                column: cantidad
            }

        };

        hoja.views = [

            {

                state: 'frozen',

                ySplit: 4,

                showGridLines: false

            }

        ];


        // FILA DE TOTALES

        if (datos.totales) {

            const fila = hoja.addRow(datos.totales);

            fila.height = 30;


            for (
                let c = 1;
                c <= cantidad;
                c++
            ) {

                const cell = fila.getCell(c);

                cell.font = {

                    name: 'Calibri',

                    bold: true,

                    size: 11,

                    color: { argb: this.blanco }

                };

                cell.fill = {

                    type: 'pattern',

                    pattern: 'solid',

                    fgColor: { argb: this.rojo }

                };

                cell.alignment = {

                    vertical: 'middle',

                    wrapText: true

                };


                if (datos.columnas[c - 1].monetaria) {

                    cell.numFmt = '#,##0.00';

                }

            }

        }


        // CONFIGURACION DE IMPRESION

        hoja.pageSetup = {

            paperSize: 9,

            orientation: 'landscape',

            fitToPage: true,

            fitToWidth: 1,

            fitToHeight: 0,

            printTitlesRow: '1:4'

        };

    }


    // ==========================================
    // DESCARGAR LIBRO EXCEL
    // ==========================================

    private async descargarExcel(

        hojas: HojaExportacion[],

        nombre: string

    ): Promise<void> {

        const libro = new ExcelJS.Workbook();

        libro.creator = 'CHARATEC';

        libro.created = new Date();

        libro.modified = new Date();


        for (const hoja of hojas) {

            this.crearHoja(libro, hoja);

        }


        const buffer = await libro.xlsx.writeBuffer();

        const bytes = new Uint8Array(buffer);

        const archivo = new Blob(

            [bytes],

            {

                type:
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

            }

        );

        saveAs(archivo, `${nombre}.xlsx`);

    }


    // ==========================================
    // EXPORTAR REPORTE FILTRADO
    // ==========================================

    async exportarReporteExcel(

        reporte: ResultadoReporte

    ): Promise<void> {
        if (reporte.modulo === 'TODOS') {
            const filas = operacionesConsolidadas(reporte);
            if (!filas.length) throw new Error('No existen registros para exportar.');
            const resumen: HojaExportacion = {
                nombre: 'Resumen',
                columnas: [{ titulo: 'Concepto', ancho: 45 }, { titulo: 'Valor', ancho: 60 }, { titulo: 'Moneda', ancho: 18 }],
                filas: [
                    ['Criterio de fecha', criterioConsolidado(reporte.filtros.criterioFecha), null],
                    ['Desde', reporte.rango.desde || 'Sin límite', null],
                    ['Hasta', reporte.rango.hasta || 'Sin límite', null],
                    ['Estado', reporte.filtros.estado || 'TODOS', null],
                    ...resumenConsolidado(reporte).map(i => [i.etiqueta, i.valor, i.moneda || null]),
                    ['Nota', 'Importes comerciales excluyen cancelados; movimientos separados; abonos acumulados directos.', null]
                ]
            };
            const anchos: Record<string, number> = {

                'Módulo': 18,

                'N.º operación': 22,

                'Canal / emisor': 30,

                'Artículo': 75,

                'Cliente / receptor': 38,

                'Tipo': 18,

                'Fecha de operación': 25,

                'Fecha real': 25,

                'Estado': 18,

                'Unidades': 12,

                'Moneda': 12,

                'Importe': 18,

                'Abonado': 18,

                'Saldo': 18

            };


            const hoja = (

                nombre: string,

                registros: typeof filas

            ): HojaExportacion => ({

                nombre,

                columnas: COLUMNAS_CONSOLIDADO.map(titulo => ({

                    titulo,

                    ancho: anchos[titulo] || 18,

                    monetaria: [

                        'Importe',
                        'Abonado',
                        'Saldo'

                    ].includes(titulo)

                })),

                filas: registros.map(valoresConsolidado)

            });
            await this.descargarExcel([
                resumen, hoja('Consolidado', filas),
                hoja('Ventas', filas.filter(f => f.origen === 'VENTA')),
                hoja('Separaciones', filas.filter(f => f.origen === 'SEPARACION')),
                hoja('Marketplace', filas.filter(f => f.origen === 'MARKETPLACE')),
                hoja('Movimientos', filas.filter(f => f.origen === 'MOVIMIENTO'))
            ], `CHARATEC_REPORTE_CONSOLIDADO_${fechaActualPeru()}`);
            return;
        }
        if (reporte.filtros.modalidad === 'UNIDADES' &&
            (reporte.modulo === 'VENTAS' || reporte.modulo === 'PEDIDOS' || reporte.modulo === 'MOVIMIENTOS')) {
            if (!reporte.unidades?.length) throw new Error('No existen unidades para exportar.');
            const canal = (reporte.filtros.canal || 'TODOS').replace(/[^a-zA-Z0-9]+/g, '_');
            await this.descargarExcel([this.hojaResumen(reporte), this.hojaUnidades(reporte)],
                `CHARATEC_REPORTE_${reporte.modulo}_${canal}_UNIDADES_${fechaActualPeru()}`);
            return;
        }
        if (reporte.modulo === 'PEDIDOS') {
            const pedidos = (reporte.pedidos || []).filter(p => !p.eliminado);
            reporte = { ...reporte, pedidos, cantidad: pedidos.length };
        }

        const hojas: HojaExportacion[] = [

            this.hojaResumen(reporte)

        ];


        switch (reporte.modulo) {

            case 'PEDIDOS':
                hojas.push(this.hojaPedidos(reporte.pedidos || []));
                break;


            case 'VENTAS':

                hojas.push(
                    this.hojaVentas(reporte.ventas)
                );

                hojas.push(

                    this.hojaProductos(

                        reporte.ventas.flatMap(v =>

                            (v.items || []).map(i => ({

                                ...i,

                                numero_venta: v.numero,

                                fecha_venta: v.fecha_venta,

                                canal: v.canal

                            }))

                        )

                    )

                );

                hojas.push(

                    this.hojaAbonos(

                        reporte.ventas.flatMap(v =>

                            (v.abonos || []).map(a => ({

                                ...a,

                                numero_venta: v.numero,

                                canal: v.canal,

                                cliente:
                                    `${v.nombres} ${v.apellidos}`,

                                tipo: v.tipo

                            }))

                        )

                    )

                );

                break;


            case 'MOVIMIENTOS':

                hojas.push(

                    this.hojaMovimientos(
                        reporte.movimientos
                    ),

                    this.hojaEquipos(
                        reporte.movimientos
                    )

                );

                break;


            case 'ABONOS':

                hojas.push(
                    this.hojaAbonos(reporte.abonos)
                );

                break;

        }


        await this.descargarExcel(

            hojas,

            `CHARATEC_REPORTE_${reporte.modulo}_${fechaActualPeru()}`

        );

    }


    // ==========================================
    // OBTENER HOJAS DE EXPORTACION GENERAL
    // ==========================================

    private obtenerHojas(

        data: DataGeneral,

        opciones: OpcionesExportacion

    ): HojaExportacion[] {

        const hojas: HojaExportacion[] = [];


        if (opciones.ventas) {

            hojas.push(
                this.hojaVentas(data.ventas)
            );

        }

        if (opciones.productos) {

            hojas.push(
                this.hojaProductos(data.productos)
            );

        }

        if (opciones.abonos) {

            hojas.push(
                this.hojaAbonos(data.abonos)
            );

        }

        if (opciones.movimientos) {

            hojas.push(
                this.hojaMovimientos(data.movimientos)
            );

        }

        if (opciones.equipos) {

            hojas.push(
                this.hojaEquipos(data.movimientos)
            );

        }

        if (opciones.clientes) {

            hojas.push(
                this.hojaClientes(data.ventas)
            );

        }


        if (!hojas.length) {

            throw new Error(

                'Selecciona al menos un grupo de información.'

            );

        }

        return hojas;

    }


    // ==========================================
    // PROTEGER CELDAS CSV
    // ==========================================

    private celdaCsv(valor: Celda): string {

        let texto = String(valor ?? '');

        if (

            typeof valor === 'string' &&

            /^[\s\uFEFF]*[=+\-@]/.test(texto)

        ) {

            texto = "'" + texto;

        }

        return '"' +

            texto.replace(/"/g, '""') +

            '"';

    }


    // ==========================================
    // GENERAR CSV
    // ==========================================

    private generarCsv(

        hoja: HojaExportacion

    ): string {

        const filas: Celda[][] = [

            hoja.columnas.map(c => c.titulo),

            ...hoja.filas

        ];

        return '\uFEFF' + filas.map(

            fila => fila.map(

                valor => this.celdaCsv(valor)

            ).join(';')

        ).join('\r\n');

    }


    // ==========================================
    // EXPORTAR ARCHIVOS CSV
    // ==========================================

    private async exportarCsv(

        hojas: HojaExportacion[],

        nombre: string

    ): Promise<void> {

        const { default: JSZip } =
            await import('jszip');

        const zip = new JSZip();

        for (const hoja of hojas) {

            zip.file(

                `${hoja.nombre}.csv`,

                this.generarCsv(hoja)

            );

        }

        const archivo = await zip.generateAsync({

            type: 'blob',

            compression: 'DEFLATE'

        });

        saveAs(archivo, `${nombre}.zip`);

    }


    // ==========================================
    // EXPORTAR JSON
    // ==========================================

    private exportarJson(

        hojas: HojaExportacion[],

        nombre: string

    ): void {

        const contenido = {

            sistema: 'CHARATEC GESTION',

            generado_at: new Date().toISOString(),

            modulos: hojas.map(h => ({

                nombre: h.nombre,

                registros: h.filas.map(fila =>

                    Object.fromEntries(

                        h.columnas.map((c, i) => [

                            c.titulo,

                            fila[i] ?? null

                        ])

                    )

                )

            }))

        };


        const archivo = new Blob(

            [JSON.stringify(contenido, null, 2)],

            {
                type: 'application/json;charset=utf-8'
            }

        );

        saveAs(archivo, `${nombre}.json`);

    }


    // ==========================================
    // EXPORTACION GENERAL
    // ==========================================

    async exportarGeneral(

        data: DataGeneral,

        opciones: OpcionesExportacion

    ): Promise<void> {

        const hojas = this.obtenerHojas(

            data,

            opciones

        );

        const nombre =

            `CHARATEC_DATA_${fechaActualPeru()}`;


        switch (opciones.formato) {

            case 'EXCEL':

                await this.descargarExcel(

                    hojas,

                    nombre

                );

                break;


            case 'CSV':

                await this.exportarCsv(

                    hojas,

                    nombre

                );

                break;


            case 'JSON':

                this.exportarJson(

                    hojas,

                    nombre

                );

                break;

        }

    }

}
