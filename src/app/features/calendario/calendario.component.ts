import {
    Component,
    OnInit,
    OnDestroy,
    ChangeDetectorRef,
    inject
} from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { RouterLink } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { A11yModule } from '@angular/cdk/a11y';

import { FullCalendarModule } from '@fullcalendar/angular';

import {
    CalendarOptions,
    EventInput,
    EventClickArg
} from '@fullcalendar/core';

import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';

import esLocale from '@fullcalendar/core/locales/es';

import {
    CalendarioService
} from '../../core/services/calendario.service';

import {
    CANALES_CALENDARIO,
    CanalCalendario,
    EventoCalendario,
    EstadoPlazo,
    FiltrosCalendario,
    fechaPeruCalendario,
    hoyCalendario,
    sumarDiasCalendario,
    mostrarFechaCalendario,
    estadoPlazoCalendario
} from '../../core/models/calendario.model';


// ==========================================
// TIPO DE VISUALIZACION
// ==========================================

type VistaFechaCalendario =
    'PERIODO' |
    'VENTA' |
    'LIMITE' |
    'REAL';


@Component({

    selector: 'app-calendario',

    imports: [

        FormsModule,
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        MatCheckboxModule,
        A11yModule,
        NgClass,
        FullCalendarModule

    ],

    templateUrl: './calendario.component.html',

    styleUrl: './calendario.component.css'

})
export class CalendarioComponent
    implements OnInit, OnDestroy {


    // ==========================================
    // SERVICIOS
    // ==========================================

    private readonly servicio =
        inject(CalendarioService);

    private readonly cdr =
        inject(ChangeDetectorRef);


    // ==========================================
    // CONFIGURACION
    // ==========================================

    readonly canales = CANALES_CALENDARIO;

    readonly empresas = [

        'CHARATEC',

        'CORPORACION CHARATEC'

    ];

    readonly estados = [

        'PENDIENTE',
        'ENVIADO',
        'ENTREGADO',
        'FACTURADO',
        'COMPLETADOS',
        'CANCELADO'

    ];

    readonly tiposFecha = [

        {
            valor: 'PERIODO',
            nombre: 'VENTA HASTA FECHA LIMITE'
        },

        {
            valor: 'VENTA',
            nombre: 'FECHA DE VENTA'
        },

        {
            valor: 'LIMITE',
            nombre: 'FECHA LIMITE'
        },

        {
            valor: 'REAL',
            nombre: 'FECHA REAL DE ENTREGA'
        }

    ] as const;


    // ==========================================
    // ESTADOS DEL COMPONENTE
    // ==========================================

    eventos: EventoCalendario[] = [];

    eventosFiltrados: EventoCalendario[] = [];

    eventosCalendario: EventInput[] = [];

    eventoSeleccionado: EventoCalendario | null = null;

    fechaSeleccionada: string | null = null;

    eventosDelDia: EventoCalendario[] = [];

    hoy = hoyCalendario();

    cargando = false;

    error = '';

    private destruido = false;

    private solicitud = 0;

    private temporizador:
        ReturnType<typeof setInterval> | undefined;


    // ==========================================
    // FILTROS
    // ==========================================

    filtros: Omit<FiltrosCalendario, 'estado'> & {
        estado: FiltrosCalendario['estado'] | 'COMPLETADOS';
    } = {

            canales: this.canales.map(c => c.valor),

            empresa: '',

            estado: '',

            buscar: '',

            mostrarCancelados: false

        };
    tipoFecha: VistaFechaCalendario = 'LIMITE';


    // ==========================================
    // FUNCIONES DEL MODELO
    // ==========================================

    fecha = mostrarFechaCalendario;


    // ==========================================
    // CONFIGURACION FULLCALENDAR
    // ==========================================

    calendarOptions: CalendarOptions = {

        plugins: [

            dayGridPlugin,

            interactionPlugin,

            listPlugin

        ],

        locale: esLocale,

        timeZone: 'UTC',

        initialDate: this.hoy,

        initialView: 'dayGridMonth',

        firstDay: 1,

        weekends: true,

        fixedWeekCount: false,

        showNonCurrentDates: true,

        height: 'auto',

        dayMaxEvents: 4,

        displayEventTime: false,

        eventDisplay: 'block',

        editable: false,

        selectable: false,

        eventStartEditable: false,

        eventDurationEditable: false,

        headerToolbar: {

            left: 'prev,next today',

            center: 'title',

            right: 'dayGridMonth,dayGridWeek,dayGridDay,listMonth'

        },

        buttonText: {

            today: 'Hoy',

            month: 'Mes',

            week: 'Semana',

            day: 'Día',

            list: 'Agenda'

        },

        dayHeaderFormat: {

            weekday: 'short'

        },

        moreLinkText: (cantidad) =>
            `+${cantidad} más`,

        noEventsText:
            'No hay operaciones para este periodo.',

        eventOrder: 'start,-duration,title',

        dayCellClassNames: (info) => {

            const fecha =
                info.date.toISOString().slice(0, 10);

            return fecha === this.hoy

                ? ['dia-actual-peru']

                : [];

        },

        eventClick: (info) => {

            this.abrirEvento(info);

        },

        dateClick: (info) => {

            this.seleccionarDia(
                info.dateStr.slice(0, 10)
            );

        }

    };


    // ==========================================
    // CICLO DE VIDA
    // ==========================================

    ngOnInit(): void {

        this.fechaSeleccionada = this.hoy;

        void this.cargar();

        this.temporizador = setInterval(() => {

            const nuevaFecha = hoyCalendario();

            if (nuevaFecha !== this.hoy) {

                this.hoy = nuevaFecha;

                this.aplicarFiltros();

            }

        }, 60000);

    }


    ngOnDestroy(): void {

        this.destruido = true;

        this.solicitud++;

        clearInterval(this.temporizador);

    }


    // ==========================================
    // CARGAR OPERACIONES DESDE SUPABASE
    // ==========================================

    async cargar(): Promise<void> {

        if (this.cargando || this.destruido) {

            return;

        }

        const actual = ++this.solicitud;

        this.cargando = true;

        this.error = '';

        try {

            const registros =
                await this.servicio.listar();

            if (

                this.destruido ||

                actual !== this.solicitud

            ) {

                return;

            }

            this.eventos = registros;

            this.aplicarFiltros();

        } catch (e) {

            if (

                this.destruido ||

                actual !== this.solicitud

            ) {

                return;

            }

            const err = e as {
                message?: string;
            };

            this.error = err.message ||
                'No fue posible cargar el calendario.';

        } finally {

            if (

                !this.destruido &&

                actual === this.solicitud

            ) {

                this.cargando = false;

                this.cdr.markForCheck();

            }

        }

    }


    // ==========================================
    // APLICAR FILTROS
    // ==========================================

    aplicarFiltros(): void {

        const texto = this.normalizarTexto(
            this.filtros.buscar
        );

        this.eventosFiltrados =
            this.eventos.filter(evento => {

                if (

                    !this.filtros.canales.includes(
                        evento.canal
                    )

                ) {

                    return false;

                }

                if (

                    this.filtros.empresa &&

                    evento.empresa !== this.filtros.empresa

                ) {

                    return false;

                }

                if (

                    !this.filtros.mostrarCancelados &&

                    evento.estado === 'CANCELADO' &&

                    this.filtros.estado !== 'CANCELADO'

                ) {

                    return false;

                }

                // FILTRO GENERAL DE COMPLETADOS

                if (this.filtros.estado === 'COMPLETADOS') {

                    if (!this.esCompletado(evento)) {

                        return false;

                    }

                } else if (

                    this.filtros.estado &&
                    evento.estado !== this.filtros.estado

                ) {

                    return false;

                }

                if (texto) {

                    const contenido =
                        this.normalizarTexto([

                            evento.numero,

                            evento.canal,

                            evento.empresa || '',

                            evento.cliente,

                            evento.responsable,

                            evento.tipo,

                            ...evento.articulos.map(
                                a => a.nombre
                            )

                        ].join(' '));

                    if (!contenido.includes(texto)) {

                        return false;

                    }

                }

                return true;

            });


        const calendario: EventInput[] = [];

        for (const evento of this.eventosFiltrados) {

            const elemento =
                this.convertirEvento(evento);

            if (elemento) {

                calendario.push(elemento);

            }

        }

        this.eventosCalendario = calendario;

        if (this.fechaSeleccionada) {

            this.seleccionarDia(
                this.fechaSeleccionada
            );

        }

        this.cdr.markForCheck();

    }


    // ==========================================
    // NORMALIZAR BUSQUEDA
    // ==========================================

    private normalizarTexto(valor: string): string {

        return (valor || '')

            .normalize('NFD')

            .replace(/[\u0300-\u036f]/g, '')

            .toUpperCase()

            .trim();

    }


    // ==========================================
    // ACTIVAR Y DESACTIVAR CANALES
    // ==========================================

    canalActivo(canal: CanalCalendario): boolean {

        return this.filtros.canales.includes(canal);

    }

    esCompletado(evento: EventoCalendario): boolean { //retorna en la adata un boleando depende a la condicion que se le enevia en el cuerpo

        return (
            evento.estado === 'ENTREGADO' ||

            (
                evento.origen === 'MARKETPLACE' &&
                evento.estado === 'FACTURADO'
            )
        );

    }
    cambiarCanal(
        canal: CanalCalendario,
        activo: boolean
    ): void {

        if (activo) {

            if (!this.canalActivo(canal)) {

                this.filtros.canales = [

                    ...this.filtros.canales,

                    canal

                ];

            }

        } else {

            this.filtros.canales =
                this.filtros.canales.filter(

                    c => c !== canal

                );

        }

        this.aplicarFiltros();

    }


    seleccionarTodosCanales(): void {

        this.filtros.canales =
            this.canales.map(c => c.valor);

        this.aplicarFiltros();

    }
    limpiarSeleccionCanales(): void {

        for (const canal of this.canales) {

            this.cambiarCanal(canal.valor, false);

        }

    }

    // ==========================================
    // LIMPIAR FILTROS
    // ==========================================

    limpiarFiltros(): void {

        this.filtros = {

            canales: this.canales.map(c => c.valor),

            empresa: '',

            estado: '',

            buscar: '',

            mostrarCancelados: false

        };
        this.tipoFecha = 'LIMITE';

        this.aplicarFiltros();

    }


    // ==========================================
    // OBTENER COLOR Y NOMBRE DEL CANAL
    // ==========================================

    colorCanal(canal: CanalCalendario): string {

        return this.canales.find(

            c => c.valor === canal

        )?.color || '#777777';

    }


    nombreCanal(canal: CanalCalendario): string {

        return this.canales.find(

            c => c.valor === canal

        )?.nombre || canal;

    }


    // ==========================================
    // ESTADOS DE VENCIMIENTO
    // ==========================================
    plazo(
        evento: EventoCalendario
    ): EstadoPlazo | 'ENVIADO' | 'FACTURADO' {

        if (this.esCompletado(evento)) {

            return 'COMPLETADO';

        }

        if (evento.estado === 'ENVIADO') {

            return 'ENVIADO';

        }

        if (evento.estado === 'FACTURADO') {

            return 'FACTURADO';

        }

        return estadoPlazoCalendario(
            evento,
            this.hoy
        );

    }


    textoPlazo(evento: EventoCalendario): string {

        const estado = this.plazo(evento);

        switch (estado) {
            case 'ENVIADO':
                return 'ENVIADO';

            case 'FACTURADO':
                return 'FACTURADO';
            case 'VENCIDO':
                return 'VENCIDO';

            case 'HOY':
                return 'VENCE HOY';

            case 'PROXIMO':
                return 'PROGRAMADO';

            case 'COMPLETADO':
                return evento.estado;

            case 'CANCELADO':
                return 'CANCELADO';

            default:
                return 'SIN FECHA LIMITE';

        }

    }


    clasePlazo(evento: EventoCalendario): string {

        return this.plazo(evento).toLowerCase();

    }


    // ==========================================
    // INDICADORES SUPERIORES
    // ==========================================

    get cantidadVencidos(): number {

        return this.eventosFiltrados.filter(

            e => this.plazo(e) === 'VENCIDO'

        ).length;

    }


    get cantidadHoy(): number {

        return this.eventosFiltrados.filter(

            e => this.plazo(e) === 'HOY'

        ).length;

    }


    get cantidadProximos(): number {

        return this.eventosFiltrados.filter(

            e => this.plazo(e) === 'PROXIMO'

        ).length;

    }
    get cantidadCompletados(): number {

        return this.eventosFiltrados.filter(
            evento => this.esCompletado(evento)
        ).length;

    }


    get cantidadSinFecha(): number {

        return this.eventosFiltrados.filter(

            e => this.plazo(e) === 'SIN_FECHA'

        ).length;

    }


    get cantidadSinFechaVisible(): number {

        return this.eventosFiltrados.length -
            this.eventosCalendario.length;

    }


    // ==========================================
    // OBTENER RANGO DEL EVENTO
    // ==========================================

    private rangoEvento(

        evento: EventoCalendario

    ): {

        inicio: string;

        fin: string;

    } | null {

        const venta = fechaPeruCalendario(
            evento.fechaInicio
        );

        const limite = fechaPeruCalendario(
            evento.fechaLimite
        );

        const real = fechaPeruCalendario(
            evento.fechaReal
        );


        if (this.tipoFecha === 'VENTA') {

            return venta

                ? {
                    inicio: venta,
                    fin: venta
                }

                : null;

        }


        if (this.tipoFecha === 'LIMITE') {

            return limite

                ? {
                    inicio: limite,
                    fin: limite
                }

                : null;

        }


        if (this.tipoFecha === 'REAL') {

            return real

                ? {
                    inicio: real,
                    fin: real
                }

                : null;

        }


        const inicio = venta || limite || real;

        if (!inicio) return null;

        let fin = limite || inicio;

        if (fin < inicio) {

            fin = inicio;

        }

        return {

            inicio,

            fin

        };

    }


    // ==========================================
    // CONVERTIR EVENTOS A FULLCALENDAR
    // ==========================================

    private convertirEvento(

        evento: EventoCalendario

    ): EventInput | null {

        const rango = this.rangoEvento(evento);

        if (!rango) return null;


        const primerArticulo =
            evento.articulos[0]?.nombre || 'Operación';


        const adicionales = Math.max(

            evento.articulos.length - 1,

            0

        );


        const nombre = adicionales > 0

            ? `${primerArticulo} +${adicionales}`

            : primerArticulo;


        const canal = this.nombreCanal(
            evento.canal
        );


        const estado = this.plazo(evento);


        const prefijo = estado === 'COMPLETADO'

            ? '✓ '

            : estado === 'VENCIDO'

                ? '! '

                : '';


        const color = this.colorCanal(
            evento.canal
        );


        return {

            id: `${evento.origen}-${evento.id}`,

            title:
                `${prefijo}${canal} | ${nombre}`,

            start: rango.inicio,

            end: sumarDiasCalendario(
                rango.fin,
                1
            ),

            allDay: true,

            backgroundColor: color,

            borderColor: color,

            textColor: '#ffffff',

            classNames: [

                'evento-charatec',

                `evento-${estado.toLowerCase()}`

            ],

            extendedProps: {

                registro: evento

            }

        };

    }


    // ==========================================
    // AGENDA DEL DIA
    // ==========================================

    seleccionarDia(fecha: string): void {

        this.fechaSeleccionada = fecha;

        this.eventosDelDia =
            this.eventosFiltrados.filter(evento => {

                const rango = this.rangoEvento(
                    evento
                );

                if (!rango) return false;

                return fecha >= rango.inicio &&

                    fecha <= rango.fin;

            });

        this.cdr.markForCheck();

    }


    // ==========================================
    // ABRIR DETALLE DE EVENTO
    // ==========================================

    abrirEvento(info: EventClickArg): void {

        info.jsEvent.preventDefault();

        const registro = info.event.extendedProps['registro'] as EventoCalendario | undefined;

        if (registro) {

            this.mostrarEvento(registro);

        }

    }


    mostrarEvento(evento: EventoCalendario): void {

        this.eventoSeleccionado = evento;

        this.cdr.markForCheck();

    }


    cerrarEvento(): void {

        this.eventoSeleccionado = null;

        this.cdr.markForCheck();

    }


    // ==========================================
    // TOTAL DE UNIDADES
    // ==========================================

    totalUnidades(evento: EventoCalendario): number {

        return evento.articulos.reduce(

            (total, articulo) =>
                total + articulo.cantidad,

            0

        );

    }


    // ==========================================
    // RUTA DEL REGISTRO ORIGINAL
    // ==========================================

    rutaEvento(evento: EventoCalendario): string[] {

        if (evento.origen === 'VENTAS') {

            return [

                '/ventas',

                evento.id

            ];

        }

        switch (evento.canal) {

            case 'SAGA FALABELLA':

                return ['/marketplace/seller'];

            case 'MERCADO LIBRE':

                return ['/marketplace/mercadolibre'];

            case 'RIPLEY':

                return ['/marketplace/ripley'];

            default:

                return ['/calendario'];

        }

    }

}