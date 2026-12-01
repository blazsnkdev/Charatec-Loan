
import { Injectable } from '@angular/core';

import { jsPDF } from 'jspdf';

import autoTable from 'jspdf-autotable';

import {
    Movimiento,
    Firma,
    total
} from '../models/movimiento.model';


@Injectable({
    providedIn: 'root'
})
export class PdfService {


    // ==========================================
    // CONFIGURACION DE COLORES
    // ==========================================

    private readonly red: [number, number, number] =
        [200, 16, 46];


    // ==========================================
    // FORMATO DE FECHA Y HORA
    // ==========================================

    private formatoFecha(valor: string | null): string {

        if (!valor) return 'Pendiente';

        return new Date(valor).toLocaleDateString(
            'es-PE',
            {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                timeZone: 'America/Lima'
            }
        );

    }


    private formatoHora(valor: string | null): string {

        if (!valor) return '—';

        return new Date(valor).toLocaleTimeString(
            'es-PE',
            {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true,
                timeZone: 'America/Lima'
            }
        );

    }


    // ==========================================
    // FORMATO DE MONEDA
    // ==========================================

    private formatoMoneda(
        importe: number,
        moneda: string
    ): string {

        const simbolo =
            moneda === 'PEN' ? 'S/' : 'US$';

        const valor = new Intl.NumberFormat(
            'en-US',
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        ).format(importe);

        return `${simbolo} ${valor}`;

    }


    // ==========================================
    // CARGAR LOGO DESDE PUBLIC
    // ==========================================

    private cargarLogo(): Promise<HTMLImageElement> {

        return new Promise((resolve, reject) => {

            const img = new Image();

            img.onload = () => resolve(img);

            img.onerror = () =>
                reject(new Error('No se encontró logo-pdf.png'));

            img.src = '/logo.png';

        });

    }


    // ==========================================
    // GENERAR DOCUMENTO PDF
    // ==========================================

    async descargar(m: Movimiento): Promise<void> {

        const d = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const red = this.red;

        const margen = 10;

        const derecha = 200;

        const ancho = 190;

        const movimiento = m as Movimiento & {
            moneda?: 'USD' | 'PEN';
        };

        const monedaActual =
            movimiento.moneda === 'PEN'
                ? 'PEN'
                : 'USD';

        const money = (n: number) =>
            this.formatoMoneda(n, monedaActual);

        const recibido = !!m.recibido_at;


        // ======================================
        // FRANJA ROJA SUPERIOR
        // ======================================

        d.setFillColor(...red);

        d.rect(0, 0, 210, 5, 'F');


        // ======================================
        // LOGO SUPERIOR IZQUIERDO
        // ======================================

        try {

            const logo = await this.cargarLogo();

            const proporcion =
                logo.naturalWidth / logo.naturalHeight;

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
        // TITULO DEL DOCUMENTO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(35);

        d.text(
            'CONSTANCIA INTERNA DE MOVIMIENTO',
            margen,
            42
        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(100);

        d.text(
            'Control de entrega y recepción de equipos',
            margen,
            48
        );


        // ======================================
        // NUMERO DE DOCUMENTO - DERECHA
        // ======================================

        d.setTextColor(...red);

        d.setFont('helvetica', 'bold');

        d.setFontSize(16);

        d.text(
            `${m.tipo} N. ${String(m.numero).padStart(6, '0')}`,
            derecha,
            17,
            { align: 'right' }
        );


        // ======================================
        // FECHA Y HORA DE REGISTRO
        // ======================================

        d.setTextColor(35);

        d.setFontSize(8);

        d.setFont('helvetica', 'bold');

        d.text(
            'FECHA DE REGISTRO',
            derecha,
            25,
            { align: 'right' }
        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        d.text(
            `${this.formatoFecha(m.creado_at)} - ${this.formatoHora(m.creado_at)}`,
            derecha,
            30,
            { align: 'right' }
        );


        // ======================================
        // FECHA Y HORA DE RECEPCION
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(8);

        d.text(
            'FECHA DE RECEPCIÓN',
            derecha,
            37,
            { align: 'right' }
        );

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        d.text(
            recibido
                ? `${this.formatoFecha(m.recibido_at)} - ${this.formatoHora(m.recibido_at)}`
                : 'Pendiente de recepción',
            derecha,
            42,
            { align: 'right' }
        );


        // ======================================
        // ESTADO DEL MOVIMIENTO
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        if (recibido) {

            d.setTextColor(22, 128, 60);

        } else {

            d.setTextColor(180, 110, 15);

        }

        d.text(
            recibido
                ? 'ESTADO: RECIBIDO'
                : 'ESTADO: PENDIENTE',
            derecha,
            50,
            { align: 'right' }
        );


        // ======================================
        // LINEA DIVISORIA
        // ======================================

        d.setDrawColor(215);

        d.setLineWidth(0.3);

        d.line(
            margen,
            56,
            derecha,
            56
        );


        // ======================================
        // INFORMACION DE LAS EMPRESAS
        // ======================================

        let y = 64;

        d.setTextColor(35);

        d.setFontSize(10);


        const dato = (
            etiqueta: string,
            valor: string
        ) => {

            d.setFont('helvetica', 'bold');

            d.text(etiqueta, margen, y);

            d.setFont('helvetica', 'normal');

            const lineas = d.splitTextToSize(
                valor,
                140
            ) as string[];

            d.text(lineas, 60, y);

            y += Math.max(7, lineas.length * 5 + 2);

        };


        dato('Empresa emisora:', m.emisor);

        dato('Empresa receptora:', m.receptor);

        dato('Responsable de entrega:', m.responsable);

        dato(
            'Responsable de recepción:',
            m.recibido_por || 'Pendiente'
        );

        dato(
            'Moneda:',
            monedaActual === 'USD'
                ? 'Dólares americanos (USD)'
                : 'Soles peruanos (PEN)'
        );


        // ======================================
        // TABLA DE EQUIPOS
        // ======================================

        autoTable(d, {

            startY: y + 3,

            head: [[
                '#',
                'Equipo / Número de serie',
                'Cant.',
                `P. unit. ${monedaActual}`,
                `Importe ${monedaActual}`
            ]],

            body: m.items.map((i, k) => [

                k + 1,

                i.nombre +
                '\nS/N: ' +
                i.series.join(', '),

                i.cantidad,

                money(i.precio),

                money(
                    Math.round(i.precio * 100)
                    * i.cantidad / 100
                )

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

                cellPadding: 3.5,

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
                    halign: 'center',
                    cellWidth: 15
                },

                3: {
                    halign: 'right',
                    cellWidth: 32
                },

                4: {
                    halign: 'right',
                    cellWidth: 32
                }

            },

            margin: {

                top: 15,

                left: margen,

                right: margen,

                bottom: 20

            }

        });


        y = (
            d as unknown as {
                lastAutoTable: {
                    finalY: number
                }
            }
        ).lastAutoTable.finalY + 10;


        // ======================================
        // CONTROL DE PAGINACION
        // ======================================

        const space = (altura: number) => {

            if (y + altura > 275) {

                d.addPage();

                y = 18;

            }

        };


        // ======================================
        // TOTAL DE EQUIPOS E IMPORTE
        // ======================================

        space(20);

        d.setFontSize(10);

        d.setTextColor(70);

        d.setFont('helvetica', 'normal');

        const unidades = m.items.reduce(
            (s, i) => s + i.cantidad,
            0
        );

        d.text(
            `Total de equipos: ${unidades}`,
            margen,
            y
        );

        d.setTextColor(25);

        d.setFont('helvetica', 'bold');

        d.setFontSize(12);

        d.text(

            m.incluye_igv

                ? 'TOTAL INCLUIDO IGV'

                : 'TOTAL SIN IGV',

            derecha,

            y,

            { align: 'right' }

        );

        d.setFontSize(19);

        d.setTextColor(...red);

        d.text(

            money(total(m)),

            derecha,

            y + 9,

            { align: 'right' }

        );

        y += 21;


        // ======================================
        // OBSERVACIONES
        // ======================================

        d.setTextColor(35);

        d.setFontSize(10);

        const observaciones = [

            {
                titulo: 'Observaciones de entrega:',
                texto: m.observaciones || '—'
            },

            {
                titulo: 'Observaciones de recepción:',
                texto: m.observacion_recepcion || '—'
            }

        ];

        for (const obs of observaciones) {

            space(12);

            d.setFont('helvetica', 'bold');

            d.text(
                obs.titulo,
                margen,
                y
            );

            y += 6;

            d.setFont('helvetica', 'normal');

            const lineas = d.splitTextToSize(
                obs.texto,
                ancho
            ) as string[];

            for (const linea of lineas) {

                space(6);

                d.text(linea, margen, y);

                y += 5;

            }

            y += 4;

        }


        // ======================================
        // FIRMAS DE CONFORMIDAD
        // ======================================

        space(65);

        y += 5;

        const firmaAncho = 90;

        const firmaAlto = 32;


        const draw = (
            firma: Firma | null,
            x: number
        ) => {

            d.setDrawColor(210);

            d.setLineWidth(0.25);

            d.rect(
                x,
                y,
                firmaAncho,
                firmaAlto
            );

            d.setDrawColor(30);

            d.setLineWidth(0.35);

            for (const s of firma || []) {

                for (let k = 1; k < s.length; k++) {

                    d.line(

                        x + 2 +
                        s[k - 1][0] * 86 / 800,

                        y + 2 +
                        s[k - 1][1] * 28 / 220,

                        x + 2 +
                        s[k][0] * 86 / 800,

                        y + 2 +
                        s[k][1] * 28 / 220

                    );

                }

            }

        };


        // FIRMA DE ENTREGA

        draw(m.firma_entrega, margen);


        // FIRMA DE RECEPCION

        draw(m.firma_recepcion, 110);


        // TITULOS DE LAS FIRMAS

        d.setTextColor(35);

        d.setFontSize(10);

        d.setFont('helvetica', 'bold');

        d.text(
            'ENTREGA',
            margen,
            y + 38
        );

        d.text(
            'RECEPCIÓN',
            110,
            y + 38
        );


        // RESPONSABLES

        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        const entrega = d.splitTextToSize(
            m.responsable,
            firmaAncho
        ) as string[];

        const recepcion = d.splitTextToSize(
            m.recibido_por || 'Pendiente de firma',
            firmaAncho
        ) as string[];

        d.text(
            entrega,
            margen,
            y + 44
        );

        d.text(
            recepcion,
            110,
            y + 44
        );


        // FECHAS DE LAS FIRMAS

        const fechaY =
            y + 44 +
            Math.max(entrega.length, recepcion.length) * 4
            + 2;

        d.setFontSize(8);

        d.setTextColor(90);

        d.text(
            `${this.formatoFecha(m.creado_at)} - ${this.formatoHora(m.creado_at)}`,
            margen,
            fechaY
        );

        d.text(
            recibido
                ? `${this.formatoFecha(m.recibido_at)} - ${this.formatoHora(m.recibido_at)}`
                : 'Pendiente de recepción',
            110,
            fechaY
        );


        // ======================================
        // PIE DE PAGINA
        // ======================================

        const paginas = d.getNumberOfPages();

        for (let p = 1; p <= paginas; p++) {

            d.setPage(p);

            d.setDrawColor(215);

            d.setLineWidth(0.25);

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

                'Documento interno. No constituye comprobante de pago.',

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
        // DESCARGAR DOCUMENTO
        // ======================================

        d.save(

            `${m.tipo.toLowerCase()}-${String(m.numero).padStart(6, '0')}.pdf`

        );

    }

}
