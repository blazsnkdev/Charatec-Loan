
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
    // FORMATO DE FECHA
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


    // ==========================================
    // FORMATO DE HORA
    // ==========================================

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
    // FORMATO DE FECHA COMPLETA
    // ==========================================

    private fechaCompleta(valor: string | null): string {

        if (!valor) return 'Pendiente de recepción';

        return `${this.formatoFecha(valor)} - ${this.formatoHora(valor)}`;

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


    async descargar(m: Movimiento): Promise<void> {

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


        const numero = String(m.numero)
            .padStart(6, '0');

        const recibido = !!m.recibido_at;

        const movimiento = m as Movimiento & {
            moneda?: 'USD' | 'PEN';
        };

        const monedaActual =
            movimiento.moneda === 'PEN'
                ? 'PEN'
                : 'USD';

        const money = (n: number) =>
            this.formatoMoneda(n, monedaActual);

        const titulos: Record<string, string> = {

            PASE: 'CONSTANCIA DE PASE',

            PRESTAMO: 'CONSTANCIA DE PRÉSTAMO',

            VENTA: 'CONSTANCIA DE VENTA'

        };

        const titulo =
            titulos[m.tipo] ||
            'CONSTANCIA DE MOVIMIENTO';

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

        d.setFont('helvetica', 'bold');

        d.setFontSize(12);

        d.setTextColor(...rojo);

        d.text(

            titulo,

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


        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(...plomo);

        d.text(

            `Registro: ${this.fechaCompleta(m.creado_at)}`,

            derecha,

            35,

            { align: 'right' }

        );


        d.text(

            `Recepción: ${this.fechaCompleta(m.recibido_at)}`,

            derecha,

            40,

            { align: 'right' }

        );



        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(
            ...(recibido ? negro : rojo)
        );

        d.text(

            recibido
                ? 'ESTADO: RECIBIDO'
                : 'ESTADO: PENDIENTE',

            derecha,

            46,

            { align: 'right' }

        );

        const escribir = (

            texto: string,

            x: number,

            y: number,

            anchoTexto: number,

            alineacion: 'left' | 'right' = 'left',

            negrita = false

        ): number => {

            d.setFont(
                'helvetica',
                negrita ? 'bold' : 'normal'
            );

            d.setFontSize(negrita ? 11 : 9);

            d.setTextColor(
                ...(negrita ? negro : plomo)
            );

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

            return y + lineas.length * 5;

        };


        // ======================================
        // EMPRESA EMISORA - IZQUIERDA
        // ======================================

        let yIzquierda = 57;

        let yDerecha = 57;


        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(...negro);

        d.text(

            'EMPRESA EMISORA',

            margen,

            yIzquierda

        );

        yIzquierda += 6;


        yIzquierda = escribir(

            m.emisor,

            margen,

            yIzquierda,

            88,

            'left',

            true

        );


        yIzquierda = escribir(

            `Responsable: ${m.responsable}`,

            margen,

            yIzquierda,

            88

        );


        yIzquierda = escribir(

            monedaActual === 'USD'

                ? 'Moneda: Dólares americanos (USD)'

                : 'Moneda: Soles peruanos (PEN)',

            margen,

            yIzquierda,

            88

        );


        // ======================================
        // EMPRESA RECEPTORA - DERECHA
        // ======================================

        d.setFont('helvetica', 'bold');

        d.setFontSize(10);

        d.setTextColor(...negro);

        d.text(

            'EMPRESA RECEPTORA',

            derecha,

            yDerecha,

            { align: 'right' }

        );

        yDerecha += 6;


        yDerecha = escribir(

            m.receptor,

            derecha,

            yDerecha,

            88,

            'right',

            true

        );


        yDerecha = escribir(

            `Responsable: ${m.recibido_por || 'Pendiente'}`,

            derecha,

            yDerecha,

            88,

            'right'

        );


        // ======================================
        // POSICION INICIAL DE LA TABLA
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

                'Producto / Número de serie',

                'Cantidad',

                `Precio ${monedaActual}`,

                `Total ${monedaActual}`

            ]],

            body: m.items.map(i => [

                i.nombre +

                '\nS/N: ' +

                (i.series || []).join(', '),

                i.cantidad,

                money(i.precio),

                money(

                    Math.round(i.precio * 100) *
                    i.cantidad / 100

                )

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

                    cellWidth: 94

                },

                1: {

                    cellWidth: 22,

                    halign: 'center'

                },

                2: {

                    cellWidth: 35,

                    halign: 'right'

                },

                3: {

                    cellWidth: 35,

                    halign: 'right',

                    fillColor: gris

                }

            },

            rowPageBreak: 'avoid',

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
        // TOTAL DE PRODUCTOS
        // ======================================

        y += 1;

        space(20);


        const unidades = m.items.reduce(

            (suma, item) =>
                suma + item.cantidad,

            0

        );


        d.setFont('helvetica', 'normal');

        d.setFontSize(9);

        d.setTextColor(...plomo);

        d.text(

            `Total de unidades: ${unidades}`,

            margen,

            y + 7

        );


        // ======================================
        // TOTAL GENERAL - FONDO ROJO
        // ======================================

        const inicioTotal = 105;

        const anchoTotal = derecha - inicioTotal;

        const altoTotal = 12;


        d.setFillColor(...rojo);

        d.rect(

            inicioTotal,

            y,

            anchoTotal,

            altoTotal,

            'F'

        );


        d.setFont('helvetica', 'bold');

        d.setFontSize(11);

        d.setTextColor(255, 255, 255);

        d.text(

            'TOTAL',

            inicioTotal + 4,

            y + 8

        );


        d.setFontSize(13);

        d.text(

            money(total(m)),

            derecha - 4,

            y + 8,

            { align: 'right' }

        );


        y += altoTotal + 13;


        // ======================================
        // OBSERVACIONES
        // ======================================

        const observaciones = [

            {

                titulo: 'OBSERVACIONES DE ENTREGA',

                texto: m.observaciones || 'Sin observaciones.'

            },

            {

                titulo: 'OBSERVACIONES DE RECEPCIÓN',

                texto: m.observacion_recepcion ||
                    'Sin observaciones.'

            }

        ];


        for (const obs of observaciones) {

            space(15);

            d.setFont('helvetica', 'bold');

            d.setFontSize(10);

            d.setTextColor(...negro);

            d.text(

                obs.titulo,

                margen,

                y

            );

            y += 6;


            d.setFont('helvetica', 'normal');

            d.setFontSize(9);

            d.setTextColor(...plomo);


            const lineas = d.splitTextToSize(

                obs.texto,

                ancho

            ) as string[];


            for (const linea of lineas) {

                space(5);

                d.text(

                    linea,

                    margen,

                    y

                );

                y += 4.5;

            }

            y += 7;

        }


        // ======================================
        // FIRMAS DE CONFORMIDAD
        // ======================================

        const firmaAncho = 83;

        const firmaAlto = 28;

        const firmaIzquierda = margen;

        const firmaDerecha = derecha - firmaAncho;


        // Preparar nombres antes de paginar

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);

        const entrega = d.splitTextToSize(

            m.responsable,

            firmaAncho

        ) as string[];


        const recepcion = d.splitTextToSize(

            m.recibido_por || 'Pendiente de firma',

            firmaAncho

        ) as string[];


        const maxLineas = Math.max(

            entrega.length,

            recepcion.length

        );


        // Reservar espacio para todo el bloque

        space(62 + maxLineas * 5);

        y += 5;


        // ======================================
        // DIBUJAR FIRMA DIGITAL
        // ======================================

        const dibujarFirma = (

            firma: Firma | null,

            x: number

        ) => {

            const escala = Math.min(

                (firmaAncho - 4) / 800,

                (firmaAlto - 4) / 220

            );

            const origenX = x +

                (firmaAncho - 800 * escala) / 2;

            const origenY = y +

                (firmaAlto - 220 * escala) / 2;


            d.setDrawColor(...negro);

            d.setLineWidth(0.35);


            for (const trazo of firma || []) {

                for (
                    let k = 1;
                    k < trazo.length;
                    k++
                ) {

                    d.line(

                        origenX +
                        trazo[k - 1][0] * escala,

                        origenY +
                        trazo[k - 1][1] * escala,

                        origenX +
                        trazo[k][0] * escala,

                        origenY +
                        trazo[k][1] * escala

                    );

                }

            }

        };


        // FIRMA DE ENTREGA

        dibujarFirma(

            m.firma_entrega,

            firmaIzquierda

        );


        // FIRMA DE RECEPCION

        dibujarFirma(

            m.firma_recepcion,

            firmaDerecha

        );


        // ======================================
        // LINEAS INFERIORES DE LAS FIRMAS
        // ======================================

        const lineaFirmaY = y + firmaAlto + 2;

        d.setDrawColor(150);

        d.setLineWidth(0.25);


        d.line(

            firmaIzquierda,

            lineaFirmaY,

            firmaIzquierda + firmaAncho,

            lineaFirmaY

        );


        d.line(

            firmaDerecha,

            lineaFirmaY,

            firmaDerecha + firmaAncho,

            lineaFirmaY

        );


        // ======================================
        // TITULOS DE LAS FIRMAS
        // ======================================

        const centroEntrega =
            firmaIzquierda + firmaAncho / 2;

        const centroRecepcion =
            firmaDerecha + firmaAncho / 2;


        d.setFont('helvetica', 'bold');

        d.setFontSize(9);

        d.setTextColor(...negro);


        d.text(

            'RESPONSABLE DE ENTREGA',

            centroEntrega,

            lineaFirmaY + 6,

            { align: 'center' }

        );


        d.text(

            'RESPONSABLE DE RECEPCIÓN',

            centroRecepcion,

            lineaFirmaY + 6,

            { align: 'center' }

        );


        // ======================================
        // NOMBRE DE LOS RESPONSABLES
        // ======================================

        d.setFont('helvetica', 'normal');

        d.setFontSize(10);


        d.text(

            entrega,

            centroEntrega,

            lineaFirmaY + 12,

            { align: 'center' }

        );


        d.text(

            recepcion,

            centroRecepcion,

            lineaFirmaY + 12,

            { align: 'center' }

        );


        // ======================================
        // FECHAS DE LAS FIRMAS
        // ======================================

        const fechaY =

            lineaFirmaY +

            12 +

            maxLineas * 5 +

            2;


        d.setFontSize(8);

        d.setTextColor(...plomo);


        d.text(

            this.fechaCompleta(m.creado_at),

            centroEntrega,

            fechaY,

            { align: 'center' }

        );


        d.text(

            this.fechaCompleta(m.recibido_at),

            centroRecepcion,

            fechaY,

            { align: 'center' }

        );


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

            `${m.tipo.toLowerCase()}-${numero}.pdf`

        );

    }

}
