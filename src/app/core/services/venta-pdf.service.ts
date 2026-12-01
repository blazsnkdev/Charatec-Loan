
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

    // ==========================================
    // COLORES CORPORATIVOS
    // ==========================================

    private readonly rojo: [number, number, number] =
        [200, 16, 46];

    private readonly negro: [number, number, number] =
        [32, 32, 32];

    private readonly gris: [number, number, number] =
        [237, 237, 237];

    private readonly plomo: [number, number, number] =
        [105, 105, 105];


    // ==========================================
    // CARGAR LOGO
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
    // GENERAR DOCUMENTO PDF
    // ==========================================

    async descargar(v: Venta): Promise<void> {

        const d = new jsPDF({

            orientation: 'portrait',

            unit: 'mm',

            format: 'a4'

        });


        const margen = 12;

        const derecha = 198;

        const ancho = derecha - margen;

        const rojo = this.rojo;

        const negro = this.negro;

        const gris = this.gris;

        const plomo = this.plomo;


        const numero = String(v.numero)
            .padStart(6, '0');

        const esSeparacion =
            v.tipo === 'SEPARACION';

        const abonado = totalAbonado(v);

        const saldo = saldoVenta(v);

        const estado = estadoPago(v);

        const cancelado =
            v.estado_entrega === 'CANCELADO';


        // ======================================
        // LOGO SUPERIOR IZQUIERDO
        // ======================================

        try {

            const logo = await this.cargarLogo();

            const proporcion =
                logo.naturalWidth /
                logo.naturalHeight;

            const logoAncho = Math.min(
                70,
                38 * proporcion
            );

            const logoAlto =
                logoAncho / proporcion;

            d.addImage(

                logo,

                'PNG',

                margen,

                10,

                logoAncho,

                logoAlto

            );

        } catch {

            d.setFont('helvetica', 'bold');

            d.setFontSize(24);

            d.setTextColor(...negro);

            d.text(
                'CHARATEC',
                margen,
                25
            );

            d.setFontSize(8);

            d.setFont('helvetica', 'normal');

            d.text(
                'TECNOLOGÍA EN TUS MANOS',
                margen,
                31
            );

        }


        // ======================================
        // NUMERO DE DOCUMENTO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(12);

        d.setTextColor(...rojo);

        d.text(

            esSeparacion
                ? 'CONSTANCIA DE SEPARACIÓN'
                : 'CONSTANCIA DE VENTA',

            derecha,

            17,

            { align: 'right' }

        );


        d.setFontSize(23);

        d.setTextColor(...negro);

        d.text(

            numero,

            derecha,

            27,

            { align: 'right' }

        );


        // ======================================
        // FECHAS Y ESTADO
        // ======================================

        d.setFontSize(9);

        d.setFont('helvetica', 'normal');

        d.setTextColor(...plomo);

        d.text(

            `Fecha de venta: ${fechaVenta(v.fecha_venta)}`,

            derecha,

            35,

            { align: 'right' }

        );

        d.text(

            `Fecha de entrega: ${fechaVenta(v.fecha_entrega)}`,

            derecha,

            40,

            { align: 'right' }

        );


        d.setFont('helvetica', 'bold');

        d.setTextColor(
            ...(cancelado ? rojo : negro)
        );

        d.text(

            cancelado
                ? 'OPERACIÓN CANCELADA'
                : `Estado de pago: ${estado}`,

            derecha,

            45,

            { align: 'right' }

        );


        // ======================================
        // DATOS COMERCIALES Y CLIENTE
        // ======================================

        const inicioDatos = 57;

        let yIzquierda = inicioDatos;

        let yDerecha = inicioDatos;


        // FUNCION PARA ESCRIBIR DATOS COMPACTOS

        const escribir = (

            texto: string,

            x: number,

            y: number,

            anchoTexto: number,

            alineacion: 'left' | 'right' = 'left'

        ): number => {

            d.setFont('helvetica', 'normal');

            d.setFontSize(9);

            d.setTextColor(...plomo);

            const lineas = d.splitTextToSize(

                texto,

                anchoTexto

            ) as string[];

            d.text(

                lineas,

                x,

                y,

                { align: alineacion }

            );

            return y + lineas.length * 4.5;

        };


        // ======================================
        // DATOS COMERCIALES - IZQUIERDA
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(...negro);

        const empresa = v.canal === 'TIKTOK'
            ? v.canal_whatsapp || 'CHARATEC'
            : v.responsable;

        d.text(

            empresa,

            margen,

            yIzquierda

        );

        yIzquierda += 6;


        yIzquierda = escribir(

            `Canal de venta: ${v.canal}`,

            margen,

            yIzquierda,

            90

        );


        yIzquierda = escribir(

            `Responsable: ${v.responsable}`,

            margen,

            yIzquierda,

            90

        );


        if (v.canal === 'TIKTOK') {

            yIzquierda = escribir(

                `WhatsApp: ${v.canal_whatsapp || '—'}`,

                margen,

                yIzquierda,

                90

            );

        } else {

            yIzquierda = escribir(

                `Orden: ${v.numero_orden || '—'}`,

                margen,

                yIzquierda,

                90

            );

        }


        yIzquierda = escribir(

            'Moneda: Soles peruanos',

            margen,

            yIzquierda,

            90

        );


        // ======================================
        // DATOS CLIENTE - DERECHA
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(...negro);

        d.text(

            'CLIENTE',

            derecha,

            yDerecha,

            { align: 'right' }

        );

        yDerecha += 6;


        yDerecha = escribir(

            `${v.nombres} ${v.apellidos}`,

            derecha,

            yDerecha,

            85,

            'right'

        );


        yDerecha = escribir(

            `${v.tipo_documento}: ${v.documento}`,

            derecha,

            yDerecha,

            85,

            'right'

        );


        if (v.celular) {

            yDerecha = escribir(

                `Celular: ${v.celular}`,

                derecha,

                yDerecha,

                85,

                'right'

            );

        }


        if (v.correo) {

            yDerecha = escribir(

                v.correo,

                derecha,

                yDerecha,

                85,

                'right'

            );

        }


        // ======================================
        // POSICION DE LA TABLA
        // ======================================

        let y = Math.max(

            yIzquierda,

            yDerecha

        ) + 8;


        // ======================================
        // TABLA DE PRODUCTOS
        // ======================================

        autoTable(d, {

            startY: y,

            head: [[

                'Producto',

                'Cantidad',

                'Precio',

                'Total'

            ]],

            body: v.items.map(i => [

                i.nombre,

                i.cantidad,

                soles(i.precio),

                soles(importeItem(i))

            ]),

            theme: 'plain',

            headStyles: {

                fillColor: negro,

                textColor: [255, 255, 255],

                fontStyle: 'bold',

                fontSize: 10,

                lineColor: [255, 255, 255],

                lineWidth: 0.25

            },

            styles: {

                font: 'helvetica',

                fontSize: 9,

                cellPadding: 3.5,

                overflow: 'linebreak',

                valign: 'middle',

                textColor: negro,

                lineColor: [220, 220, 220],

                lineWidth: {
                    bottom: 0.25
                }

            },

            columnStyles: {

                0: {

                    cellWidth: 98

                },

                1: {

                    cellWidth: 22,

                    halign: 'center'

                },

                2: {

                    cellWidth: 33,

                    halign: 'right'

                },

                3: {

                    cellWidth: 33,

                    halign: 'right',

                    fillColor: gris

                }

            },

            rowPageBreak: 'avoid',

            margin: {

                top: 14,

                left: margen,

                right: margen,

                bottom: 18

            }

        });


        y = (

            d as unknown as {

                lastAutoTable: {

                    finalY: number

                }

            }

        ).lastAutoTable.finalY;


        // ======================================
        // CONTROL DE PAGINACION
        // ======================================

        const space = (altura: number) => {

            if (y + altura > 275) {

                d.addPage();

                y = 15;

            }

        };


        // ======================================
        // RESUMEN DE TOTALES
        // SIN DESGLOSE DE IGV
        // ======================================

        y += 1;

        space(32);


        const inicioResumen = 105;

        const anchoEtiqueta = 51;

        const anchoMonto =
            derecha - inicioResumen - anchoEtiqueta;

        const altoFila = 10;


        const filaMonto = (

            etiqueta: string,

            monto: string,

            destacada = false

        ) => {


            // FONDO ETIQUETA

            if (destacada) {

                d.setFillColor(...rojo);

            } else {

                d.setFillColor(255, 255, 255);

            }

            d.rect(

                inicioResumen,

                y,

                anchoEtiqueta,

                altoFila,

                'F'

            );


            // FONDO IMPORTE

            d.setFillColor(

                ...(destacada ? rojo : gris)

            );

            d.rect(

                inicioResumen + anchoEtiqueta,

                y,

                anchoMonto,

                altoFila,

                'F'

            );


            // TEXTO

            d.setFont('helvetica', 'bold');

            d.setFontSize(destacada ? 11 : 10);

            if (destacada) {

                d.setTextColor(255, 255, 255);

            } else {

                d.setTextColor(...negro);

            }


            d.text(

                etiqueta,

                inicioResumen + 3,

                y + 6.5

            );

            d.text(

                monto,

                derecha - 3,

                y + 6.5,

                { align: 'right' }

            );


            // DIVISOR ENTRE FILAS

            d.setDrawColor(220);

            d.setLineWidth(0.2);

            d.line(

                inicioResumen,

                y + altoFila,

                derecha,

                y + altoFila

            );

            y += altoFila;

        };


        filaMonto(

            'Total venta',

            soles(Number(v.total))

        );


        filaMonto(

            'Total abonado',

            soles(abonado)

        );


        if (!cancelado) {

            filaMonto(

                'Saldo pendiente',

                soles(saldo),

                true

            );

        } else {

            filaMonto(

                'Estado',

                'CANCELADO',

                true

            );

        }


        // ======================================
        // REGISTRO DE PAGOS
        // ======================================

        if (v.abonos.length > 0) {

            y += 12;

            space(24);

            d.setFont('helvetica', 'bold');

            d.setFontSize(10);

            d.setTextColor(...negro);

            d.text(

                'REGISTRO DE PAGOS',

                margen,

                y

            );


            autoTable(d, {

                startY: y + 4,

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

                theme: 'plain',

                headStyles: {

                    fillColor: negro,

                    textColor: [255, 255, 255],

                    fontStyle: 'bold',

                    fontSize: 9,

                    lineColor: [255, 255, 255],

                    lineWidth: 0.25

                },

                styles: {

                    font: 'helvetica',

                    fontSize: 9,

                    cellPadding: 3,

                    textColor: negro,

                    overflow: 'linebreak',

                    lineColor: [220, 220, 220],

                    lineWidth: {
                        bottom: 0.2
                    }

                },

                columnStyles: {

                    3: {

                        cellWidth: 38,

                        halign: 'right',

                        fillColor: gris

                    }

                },

                rowPageBreak: 'avoid',

                margin: {

                    top: 14,

                    left: margen,

                    right: margen,

                    bottom: 18

                }

            });


            y = (

                d as unknown as {

                    lastAutoTable: {

                        finalY: number

                    }

                }

            ).lastAutoTable.finalY;

        }


        // ======================================
        // OBSERVACIONES
        // ======================================

        y += 12;

        space(15);

        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(...negro);

        d.text(

            'OBSERVACIONES',

            margen,

            y

        );

        y += 5;


        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(...plomo);


        const observaciones = d.splitTextToSize(

            v.observaciones || 'Sin observaciones.',

            ancho

        ) as string[];


        for (const linea of observaciones) {

            space(5);

            d.text(

                linea,

                margen,

                y

            );

            y += 4.5;

        }


        // ======================================
        // ESTADO DE ENTREGA
        // ======================================

        y += 4;

        space(12);

        y = escribir(

            `Estado de entrega: ${v.estado_entrega}`,

            margen,

            y,

            ancho

        );


        if (v.fecha_entregado) {

            escribir(

                `Entrega efectiva: ${fechaVenta(v.fecha_entregado)}`,

                margen,

                y,

                ancho

            );

        }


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

                282,

                derecha,

                282

            );


            d.setFont('helvetica', 'normal');

            d.setFontSize(8);

            d.setTextColor(...plomo);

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
        // DESCARGAR PDF
        // ======================================

        d.save(

            `${esSeparacion
                ? 'separacion'
                : 'venta'}-${numero}.pdf`

        );

    }

}
