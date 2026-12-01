
import { Injectable } from '@angular/core';

import { jsPDF } from 'jspdf';

import autoTable from 'jspdf-autotable';

import {
    Venta,
    soles,
    fechaVenta,
    importeItem,
    totalAbonado,
    saldoVenta,
    estadoPago
} from '../models/venta.model';


@Injectable({
    providedIn: 'root'
})
export class VentaPdfService {

    private readonly red: [number, number, number] =
        [200, 16, 46];


    // ==========================================
    // CARGAR LOGO CORPORATIVO
    // ==========================================

    private cargarLogo(): Promise<HTMLImageElement> {

        return new Promise((resolve, reject) => {

            const img = new Image();

            img.onload = () => resolve(img);

            img.onerror = () =>
                reject(new Error('Logo no disponible'));

            img.src = '/logo-pdf.png';

        });

    }


    // ==========================================
    // GENERAR PDF
    // ==========================================

    async descargar(v: Venta): Promise<void> {

        const d = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const margen = 10;

        const derecha = 200;

        const ancho = 190;

        const red = this.red;

        const numero = String(v.numero)
            .padStart(6, '0');

        const esSeparacion =
            v.tipo === 'SEPARACION';

        const abonado = totalAbonado(v);

        const saldo = saldoVenta(v);

        const estado = estadoPago(v);

        const unidades = v.items.reduce(
            (suma, i) => suma + i.cantidad,
            0
        );


        // ======================================
        // FRANJA CORPORATIVA
        // ======================================

        d.setFillColor(...red);

        d.rect(0, 0, 210, 5, 'F');


        // ======================================
        // LOGO SUPERIOR IZQUIERDO
        // ======================================

        try {

            const logo = await this.cargarLogo();

            const proporcion =
                logo.naturalWidth /
                logo.naturalHeight;

            const logoAncho = Math.min(
                90,
                25 * proporcion
            );

            const logoAlto =
                logoAncho / proporcion;

            d.addImage(

                logo,

                'PNG',

                margen,

                11,

                logoAncho,

                logoAlto

            );

        } catch {

            d.setFont('helvetica', 'bold');

            d.setFontSize(24);

            d.setTextColor(...red);

            d.text('CHARATEC', margen, 24);

        }


        // ======================================
        // TITULO IZQUIERDO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(35);

        d.text(

            esSeparacion
                ? 'CONSTANCIA DE SEPARACIÓN'
                : 'CONSTANCIA DE VENTA',

            margen,

            42

        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(100);

        d.text(

            'Control comercial de productos',

            margen,

            48

        );


        // ======================================
        // NUMERO DE DOCUMENTO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(15);

        d.setTextColor(...red);

        d.text(

            `${esSeparacion
                ? 'SEPARACIÓN'
                : 'VENTA'} N. ${numero}`,

            derecha,

            17,

            { align: 'right' }

        );


        // ======================================
        // FECHAS SUPERIORES
        // ======================================

        d.setFontSize(8);

        d.setTextColor(35);

        d.text(
            'FECHA DE VENTA',
            derecha,
            25,
            { align: 'right' }
        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        d.text(

            fechaVenta(v.fecha_venta),

            derecha,

            30,

            { align: 'right' }

        );


        d.setFont('helvetica', 'bold');

        d.setFontSize(8);

        d.text(

            'FECHA LÍMITE DE ENTREGA',

            derecha,

            37,

            { align: 'right' }

        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        d.text(

            fechaVenta(v.fecha_entrega),

            derecha,

            42,

            { align: 'right' }

        );


        // ======================================
        // ESTADO DEL PAGO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        if (v.estado_entrega === 'CANCELADO') {

            d.setTextColor(...red);

            d.text(

                'OPERACIÓN CANCELADA',

                derecha,

                50,

                { align: 'right' }

            );

        } else {

            if (estado === 'PAGADO') {

                d.setTextColor(22, 128, 60);

            } else {

                d.setTextColor(180, 110, 15);

            }

            d.text(

                `ESTADO DE PAGO: ${estado}`,

                derecha,

                50,

                { align: 'right' }

            );

        }


        // ======================================
        // DIVISOR
        // ======================================

        d.setDrawColor(210);

        d.setLineWidth(0.3);

        d.line(margen, 56, derecha, 56);


        // ======================================
        // CONTROL DE PAGINACION
        // ======================================

        let y = 64;

        const space = (altura: number) => {

            if (y + altura > 275) {

                d.addPage();

                y = 18;

            }

        };


        // ======================================
        // FUNCION PARA MOSTRAR DATOS
        // ======================================

        const dato = (
            etiqueta: string,
            valor: string
        ) => {

            d.setFontSize(10);

            d.setTextColor(35);

            d.setFont('helvetica', 'normal');

            const lineas = d.splitTextToSize(
                valor || '—',
                134
            ) as string[];

            space(7);

            d.setFont('helvetica', 'bold');

            d.text(
                etiqueta,
                margen,
                y
            );

            d.setFont('helvetica', 'normal');

            for (const linea of lineas) {

                space(6);

                d.text(linea, 66, y);

                y += 5;

            }

            y += 2;

        };


        // ======================================
        // DATOS DEL CLIENTE
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(...red);

        d.text(
            '01 / DATOS DEL CLIENTE',
            margen,
            y
        );

        y += 8;

        dato(
            'Cliente:',
            `${v.nombres} ${v.apellidos}`
        );

        dato(
            `${v.tipo_documento}:`,
            v.documento
        );

        dato(
            'Celular:',
            v.celular || '—'
        );

        dato(
            'Correo:',
            v.correo || '—'
        );


        // ======================================
        // DATOS COMERCIALES
        // ======================================

        y += 4;

        space(15);

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(...red);

        d.text(
            '02 / DATOS COMERCIALES',
            margen,
            y
        );

        y += 8;

        dato(
            'Canal de venta:',
            v.canal
        );

        dato(
            'Responsable:',
            v.responsable
        );

        if (v.canal === 'TIKTOK') {

            dato(
                'Canal de WhatsApp:',
                v.canal_whatsapp || '—'
            );

        } else {

            dato(
                'Número de orden:',
                v.numero_orden || '—'
            );

        }

        dato(
            'Moneda:',
            'Soles peruanos - Incluido IGV'
        );


        // ======================================
        // TABLA DE PRODUCTOS
        // ======================================

        y += 4;

        space(20);

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(...red);

        d.text(
            '03 / PRODUCTOS',
            margen,
            y
        );

        autoTable(d, {

            startY: y + 5,

            head: [[

                '#',

                'Descripción del producto',

                'Cant.',

                'P. unitario',

                'Importe'

            ]],

            body: v.items.map((i, k) => [

                k + 1,

                i.nombre,

                i.cantidad,

                soles(i.precio),

                soles(importeItem(i))

            ]),

            theme: 'striped',

            headStyles: {

                fillColor: red,

                textColor: [255, 255, 255],

                fontStyle: 'bold',

                fontSize: 9

            },

            styles: {

                font: 'helvetica',

                fontSize: 9,

                cellPadding: 3,

                overflow: 'linebreak',

                valign: 'middle',

                textColor: [35, 35, 35]

            },

            alternateRowStyles: {

                fillColor: [245, 245, 245]

            },

            columnStyles: {

                0: {
                    cellWidth: 10
                },

                2: {
                    cellWidth: 15,
                    halign: 'center'
                },

                3: {
                    cellWidth: 30,
                    halign: 'right'
                },

                4: {
                    cellWidth: 34,
                    halign: 'right'
                }

            },

            margin: {

                top: 15,

                left: margen,

                right: margen,

                bottom: 22

            }

        });

        y = (
            d as unknown as {
                lastAutoTable: {
                    finalY: number
                }
            }
        ).lastAutoTable.finalY + 9;


        // ======================================
        // RESUMEN DE IMPORTES
        // ======================================

        space(42);

        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(100);

        d.text(

            `Total de unidades: ${unidades}`,

            margen,

            y

        );


        const filaMonto = (

            titulo: string,

            monto: number,

            color: [number, number, number],

            tamano = 11

        ) => {

            d.setFont('helvetica', 'bold');

            d.setFontSize(tamano);

            d.setTextColor(...color);

            d.text(

                titulo,

                140,

                y,

                { align: 'right' }

            );

            d.text(

                soles(monto),

                derecha,

                y,

                { align: 'right' }

            );

            y += 9;

        };


        filaMonto(

            'TOTAL INCLUIDO IGV:',

            Number(v.total),

            [35, 35, 35]

        );

        filaMonto(

            'TOTAL ABONADO:',

            abonado,

            [22, 128, 60]

        );


        d.setDrawColor(210);

        d.line(85, y - 5, derecha, y - 5);

        y += 3;


        if (v.estado_entrega !== 'CANCELADO') {

            filaMonto(

                'SALDO PENDIENTE:',

                saldo,

                saldo > 0
                    ? red
                    : [22, 128, 60],

                13

            );

        } else {

            d.setFontSize(10);

            d.setTextColor(...red);

            d.text(

                'OPERACIÓN CANCELADA',

                derecha,

                y,

                { align: 'right' }

            );

            y += 9;

        }


        // ======================================
        // HISTORIAL DE ABONOS
        // ======================================

        if (v.abonos.length > 0) {

            y += 4;

            space(23);

            d.setFont('helvetica', 'bold');

            d.setFontSize(11);

            d.setTextColor(...red);

            d.text(

                '04 / REGISTRO DE PAGOS',

                margen,

                y

            );


            autoTable(d, {

                startY: y + 5,

                head: [[

                    'Fecha y hora',

                    'Medio de pago',

                    'Operación',

                    'Monto'

                ]],

                body: v.abonos.map(a => [

                    fechaVenta(a.creado_at),

                    a.medio_pago,

                    a.numero_operacion || '—',

                    soles(a.monto)

                ]),

                theme: 'striped',

                headStyles: {

                    fillColor: [35, 35, 35],

                    textColor: [255, 255, 255]

                },

                styles: {

                    font: 'helvetica',

                    fontSize: 9,

                    cellPadding: 3,

                    overflow: 'linebreak'

                },

                columnStyles: {

                    3: {
                        halign: 'right',
                        cellWidth: 35
                    }

                },

                margin: {

                    top: 15,

                    left: margen,

                    right: margen,

                    bottom: 22

                }

            });


            y = (
                d as unknown as {
                    lastAutoTable: {
                        finalY: number
                    }
                }
            ).lastAutoTable.finalY + 10;

        }


        // ======================================
        // OBSERVACIONES
        // ======================================

        space(16);

        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(35);

        d.text(
            'OBSERVACIONES',
            margen,
            y
        );

        y += 6;

        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        const observaciones = d.splitTextToSize(

            v.observaciones ||
                'Sin observaciones adicionales.',

            ancho

        ) as string[];


        for (const linea of observaciones) {

            space(6);

            d.text(linea, margen, y);

            y += 5;

        }


        // ======================================
        // INFORMACION DE ENTREGA
        // ======================================

        y += 5;

        space(22);

        dato(

            'Estado de entrega:',

            v.estado_entrega

        );

        if (v.fecha_entregado) {

            dato(

                'Entrega efectiva:',

                fechaVenta(v.fecha_entregado)

            );

        }


        // ======================================
        // PIE DE PAGINA
        // ======================================

        const paginas = d.getNumberOfPages();

        for (let p = 1; p <= paginas; p++) {

            d.setPage(p);

            d.setDrawColor(210);

            d.setLineWidth(.25);

            d.line(

                margen,

                282,

                derecha,

                282

            );

            d.setFont('helvetica', 'normal');

            d.setFontSize(8);

            d.setTextColor(100);

            d.text(

                'Constancia comercial. No constituye comprobante de pago.',

                margen,

                288

            );

            d.text(

                `${p}/${paginas}`,

                derecha,

                288,

                { align: 'right' }

            );

        }


        // ======================================
        // DESCARGAR ARCHIVO
        // ======================================

        d.save(

            `${esSeparacion
                ? 'separacion'
                : 'venta'}-${numero}.pdf`

        );

    }

}
