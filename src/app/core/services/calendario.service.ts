import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
    EventoCalendario,
    CanalCalendario,
    EstadoCalendario,
    fechaPeruCalendario
} from '../models/calendario.model';


@Injectable({
    providedIn: 'root'
})
export class CalendarioService {

    private readonly c =
        inject(SupabaseService).client;


    // ==========================================
    // CONSULTAR TODAS LAS OPERACIONES
    // ==========================================

    async listar(): Promise<EventoCalendario[]> {

        const [ventas, marketplace] = await Promise.all([

            this.listarVentas(),

            this.listarMarketplace()

        ]);

        return [

            ...ventas,

            ...marketplace

        ].sort((a, b) =>

            (a.fechaInicio || '').localeCompare(
                b.fechaInicio || ''
            )

        );

    }


    // ==========================================
    // VENTAS TIKTOK Y PAGINA WEB
    // ==========================================

    private async listarVentas():
        Promise<EventoCalendario[]> {

        const registros: EventoCalendario[] = [];

        const limite = 500;

        let inicio = 0;

        while (true) {

            const { data, error } = await this.c

                .from('ventas')

                .select(`
                    id,
                    numero,
                    canal,
                    tipo,
                    nombres,
                    apellidos,
                    responsable,
                    canal_whatsapp,
                    fecha_venta,
                    fecha_entrega,
                    fecha_entregado,
                    estado_entrega,
                    items:venta_items(
                        nombre,
                        cantidad
                    )
                `)

                .in('canal', [
                    'TIKTOK',
                    'PAGINA WEB'
                ])

                .order('numero', {
                    ascending: true
                })

                .order('id', {
                    ascending: true
                })

                .range(
                    inicio,
                    inicio + limite - 1
                );


            if (error) throw error;

            if (!data?.length) break;


            for (const v of data) {

                registros.push({

                    id: v.id,

                    origen: 'VENTAS',

                    canal: v.canal as CanalCalendario,

                    empresa:
                        this.obtenerEmpresa(
                            v.canal_whatsapp
                        ),

                    numero:
                        String(v.numero).padStart(6, '0'),

                    tipo: v.tipo,

                    cliente:
                        `${v.nombres} ${v.apellidos}`.trim(),

                    responsable:
                        v.responsable || '',

                    fechaInicio: v.fecha_venta,

                    fechaLimite: v.fecha_entrega,

                    fechaEnvio: null,

                    fechaReal: v.fecha_entregado,

                    estado:
                        v.estado_entrega as EstadoCalendario,

                    articulos: (v.items || []).map(i => ({

                        nombre: i.nombre,

                        cantidad: Number(i.cantidad)

                    }))

                });

            }

            inicio += data.length;

        }

        return registros;

    }


    // ==========================================
    // PEDIDOS DE MARKETPLACE
    // ==========================================

    private async listarMarketplace():
        Promise<EventoCalendario[]> {

        const registros: EventoCalendario[] = [];

        const limite = 500;

        let inicio = 0;


        while (true) {

            const { data, error } = await this.c

                .from('marketplace_pedidos')

                .select(`
                    id,
                    numero_pedido,
                    empresa,
                    canal,
                    articulo,
                    cantidad,
                    cliente_nombre,
                    fecha_compra,
                    tiempo_envio_prometido,
                    fecha_envio,
                    fecha_entrega,
                    estado
                `)

                .eq('eliminado', false)

                .in('canal', [

                    'SAGA FALABELLA',

                    'MERCADO LIBRE',

                    'RIPLEY'

                ])

                .order('id', {
                    ascending: true
                })

                .range(
                    inicio,
                    inicio + limite - 1
                );


            if (error) throw error;

            if (!data?.length) break;


            for (const p of data) {

                registros.push({

                    id: p.id,

                    origen: 'MARKETPLACE',

                    canal: p.canal as CanalCalendario,

                    empresa: p.empresa,

                    numero: p.numero_pedido,

                    tipo: 'PEDIDO',

                    cliente: p.cliente_nombre || '',

                    responsable: '',

                    fechaInicio:
                        fechaPeruCalendario(
                            p.fecha_compra
                        ),

                    fechaLimite:
                        fechaPeruCalendario(
                            p.tiempo_envio_prometido
                        ),

                    fechaEnvio: p.fecha_envio,

                    fechaReal: p.fecha_entrega,

                    estado:
                        p.estado as EstadoCalendario,

                    articulos: [

                        {
                            nombre: p.articulo,

                            cantidad: Number(p.cantidad)
                        }

                    ]

                });

            }

            inicio += data.length;

        }

        return registros;

    }


    // ==========================================
    // IDENTIFICAR EMPRESA DE VENTAS
    // ==========================================

    private obtenerEmpresa(
        canalWhatsapp: string | null
    ): string | null {

        const valor = (canalWhatsapp || '')

            .toUpperCase()

            .trim();


        if (
            valor.includes('CORPORACION CHARATEC') ||
            valor.includes('CORPORACIÓN CHARATEC')
        ) {

            return 'CORPORACION CHARATEC';

        }


        if (valor.includes('CHARATEC')) {

            return 'CHARATEC';

        }


        return null;

    }

}