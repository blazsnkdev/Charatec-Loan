
import { Component, input } from '@angular/core';

import {
    Movimiento,
    fecha,
    moneda,
    total,
    Firma
} from '../../../core/models/movimiento.model';


@Component({

    selector: 'app-documento',

    template: `

        @if(m(); as d) {

            <section class="island">

                <!-- ==========================================
                     ENCABEZADO DEL DOCUMENTO
                ========================================== -->

                <div class="section-head">

                    <h2>
                        {{ d.tipo }} N.º {{ d.numero }}
                    </h2>

                    <span
                        class="status"
                        [class.received]="d.recibido_at">

                        {{ d.recibido_at
                            ? 'RECIBIDO'
                            : 'PENDIENTE' }}

                    </span>

                </div>


                <!-- ==========================================
                     DATOS DEL MOVIMIENTO
                ========================================== -->

                <div class="document-grid">

                    <div>

                        <small>EMISOR</small>

                        <b>{{ d.emisor }}</b>

                    </div>

                    <div>

                        <small>RECEPTOR</small>

                        <b>{{ d.receptor }}</b>

                    </div>

                    <div>

                        <small>RESPONSABLE</small>

                        <b>{{ d.responsable }}</b>

                    </div>

                    <div>

                        <small>REGISTRO</small>

                        <b>{{ fecha(d.creado_at) }}</b>

                    </div>

                    <div>

                        <small>RECEPCIÓN</small>

                        <b>{{ fecha(d.recibido_at) }}</b>

                    </div>

                    <div>

                        <small>RECIBIDO POR</small>

                        <b>{{ d.recibido_por || '—' }}</b>

                    </div>

                </div>


                <!-- ==========================================
                     TABLA DE EQUIPOS
                ========================================== -->

                <div class="table-wrap">

                    <table>

                        <thead>

                            <tr>

                                <th>Equipo / Series</th>

                                <th>Cant.</th>

                                <th>
                                    Precio {{ d.moneda || '' }}
                                </th>

                                <th>
                                    Importe {{ d.moneda || '' }}
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            @for(i of d.items; track $index) {

                                <tr>

                                    <td>

                                        <b>{{ i.nombre }}</b>

                                        <small>
                                            {{ i.series.join(', ') }}
                                        </small>

                                    </td>

                                    <td>

                                        {{ i.cantidad }}

                                    </td>

                                    <td>

                                        {{ moneda(
                                            i.precio,
                                            d.moneda
                                        ) }}

                                    </td>

                                    <td>

                                        {{ moneda(
                                            i.precio * i.cantidad,
                                            d.moneda
                                        ) }}

                                    </td>

                                </tr>

                            }

                        </tbody>

                    </table>

                </div>


                <!-- ==========================================
                     TOTAL DEL MOVIMIENTO
                ========================================== -->

                <div class="total">

                    <span>

                        {{ d.incluye_igv
                            ? 'TOTAL INCLUIDO IGV'
                            : 'TOTAL SIN IGV' }}

                    </span>

                    <strong>

                        {{ moneda(total(d), d.moneda) }}

                    </strong>

                </div>


                <!-- ==========================================
                     OBSERVACIONES
                ========================================== -->

                <p>

                    Observaciones:
                    {{ d.observaciones || '—' }}

                </p>


                <!-- ==========================================
                     FIRMAS DIGITALES
                ========================================== -->

                <div class="form-grid">

                    <!-- FIRMA DE ENTREGA -->

                    <div>

                        <h3>Firma de entrega</h3>

                        <svg
                            viewBox="0 0 800 220"
                            class="signature-preview">

                            @for(s of d.firma_entrega; track $index) {

                                <polyline
                                    [attr.points]="points(s)"
                                    fill="none"
                                    stroke="#222"
                                    stroke-width="3"/>

                            }

                        </svg>

                    </div>


                    <!-- FIRMA DE RECEPCION -->

                    <div>

                        <h3>Firma de recepción</h3>

                        @if(d.firma_recepcion; as f) {

                            <svg
                                viewBox="0 0 800 220"
                                class="signature-preview">

                                @for(s of f; track $index) {

                                    <polyline
                                        [attr.points]="points(s)"
                                        fill="none"
                                        stroke="#222"
                                        stroke-width="3"/>

                                }

                            </svg>

                        } @else {

                            <p>Pendiente de firma.</p>

                        }

                    </div>

                </div>


                <!-- ==========================================
                     OBSERVACIONES DE RECEPCION
                ========================================== -->

                @if(d.recibido_at) {

                    <p>

                        Observaciones de recepción:

                        {{ d.observacion_recepcion || '—' }}

                    </p>

                }

            </section>

        }

    `

})

export class DocumentoComponent {

    m = input.required<Movimiento>();

    fecha = fecha;

    moneda = moneda;

    total = total;


    // ==========================================
    // GENERAR TRAZOS DE FIRMA
    // ==========================================

    points(s: Firma[number]) {

        return s.map(p => p.join(',')).join(' ');

    }

}
