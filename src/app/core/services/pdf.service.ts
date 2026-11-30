import { Injectable } from '@angular/core'; import { jsPDF } from 'jspdf'; import autoTable from 'jspdf-autotable'; import { Movimiento, Firma, fecha, moneda, total } from '../models/movimiento.model';
@Injectable({ providedIn: 'root' }) export class PdfService {
    descargar(m: Movimiento) {
        const d = new jsPDF(); const red: [number, number, number] = [200, 16, 46]; d.setFillColor(...red); d.rect(0, 0, 210, 5, 'F'); d.setFontSize(22); d.setTextColor(...red); d.text('CHARALOAN', 14, 21); d.setFontSize(11); d.setTextColor(35); d.text(`${m.tipo} N. ${String(m.numero).padStart(6, '0')}`, 196, 21, { align: 'right' }); d.setFontSize(10); d.text('CONSTANCIA INTERNA DE MOVIMIENTO', 14, 30); let y = 42; for (const text of [`Emisor: ${m.emisor}`, `Receptor: ${m.receptor}`, `Responsable: ${m.responsable}`, `Registro: ${fecha(m.creado_at)}`, `Recepción: ${fecha(m.recibido_at)}`, `Estado: ${m.recibido_at ? 'RECIBIDO' : 'PENDIENTE'}`]) { d.text(text, 14, y); y += 6; }
        autoTable(d, { startY: y + 3, head: [['#', 'Equipo / serie', 'Cant.', 'P. unit. USD', 'Importe USD']], body: m.items.map((i, k) => [k + 1, i.nombre + '\nS/N: ' + i.series.join(', '), i.cantidad, moneda(i.precio), moneda(i.precio * i.cantidad)]), headStyles: { fillColor: red }, styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' }, columnStyles: { 0: { cellWidth: 10 }, 2: { halign: 'right', cellWidth: 15 }, 3: { halign: 'right', cellWidth: 29 }, 4: { halign: 'right', cellWidth: 29 } }, margin: { bottom: 20 } }); y = ((d as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY) + 9;
        const space = (h: number) => { if (y + h > 275) { d.addPage(); y = 18; } }; space(15); d.setFontSize(12);
        d.text(
            (m.incluye_igv
                ? 'TOTAL INCLUIDO IGV: '
                : 'TOTAL SIN IGV: ')
            + moneda(total(m)),
            196,
            y,
            { align: 'right' }
        );
        y += 10; d.setFontSize(10); for (const t of [`Observaciones: ${m.observaciones || '—'}`, `Observaciones recepción: ${m.observacion_recepcion || '—'}`]) { for (const line of d.splitTextToSize(t, 182) as string[]) { space(6); d.text(line, 14, y); y += 5; } } space(65); y += 8; const draw = (f: Firma | null, x: number) => { d.setDrawColor(210); d.rect(x, y, 82, 26); d.setDrawColor(30); d.setLineWidth(.35); for (const s of f || []) for (let k = 1; k < s.length; k++)d.line(x + 2 + s[k - 1][0] * 78 / 800, y + 2 + s[k - 1][1] * 22 / 220, x + 2 + s[k][0] * 78 / 800, y + 2 + s[k][1] * 22 / 220); }; draw(m.firma_entrega, 14); draw(m.firma_recepcion, 114); d.text('ENTREGA', 14, y + 32); d.text('RECEPCIÓN', 114, y + 32); d.text(d.splitTextToSize(m.responsable, 82), 14, y + 38); d.text(d.splitTextToSize(m.recibido_por || 'Pendiente de firma', 82), 114, y + 38); for (let p = 1; p <= d.getNumberOfPages(); p++) { d.setPage(p); d.setFontSize(8); d.setTextColor(100); d.text('Documento interno. No constituye comprobante de pago.', 14, 288); d.text(`${p}/${d.getNumberOfPages()}`, 196, 288, { align: 'right' }); } d.save(`movimiento-${m.numero}.pdf`);
    }
}
