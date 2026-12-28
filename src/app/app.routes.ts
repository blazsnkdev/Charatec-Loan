import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';

import {
    ListadoComponent as VentasListadoComponent
} from './features/ventas/listado/listado.component';

import {
    RegistroComponent as VentasRegistroComponent
} from './features/ventas/registro/registro.component';

import {
    DetalleComponent as VentasDetalleComponent
} from './features/ventas/detalle/detalle.component';


export const routes: Routes = [

    // ==========================================
    // RUTAS PUBLICAS
    // ==========================================

    {
        path: 'login',
        loadComponent: () =>
            import('./features/auth/login/login.component')
                .then(m => m.LoginComponent)
    },

    {
        path: 'recepcion/:token',
        loadComponent: () =>
            import('./features/recepcion/recepcion.component')
                .then(m => m.RecepcionComponent)
    },


    // ==========================================
    // RUTAS PROTEGIDAS
    // ==========================================

    {
        path: '',

        canActivate: [authGuard],

        canActivateChild: [authGuard],

        loadComponent: () =>
            import('./layout/main-layout/main-layout.component')
                .then(m => m.MainLayoutComponent),

        children: [

            // ==================================
            // RUTA PRINCIPAL
            // ==================================
            {
                path: '',
                pathMatch: 'full',
                redirectTo: 'calendario'
            },

            {
                path: 'calendario',
                loadComponent: () =>
                    import('./features/calendario/calendario.component')
                        .then(m => m.CalendarioComponent)
            },


            // ==================================
            // MODULO DE VENTAS
            // ==================================

            {
                path: 'ventas',
                component: VentasListadoComponent
            },

            {
                path: 'ventas/nuevo',
                component: VentasRegistroComponent
            },

            {
                path: 'ventas/:id',
                component: VentasDetalleComponent
            },

            // ==========================================
            // MODULO DE MARKETPLACE
            // ==========================================

            {
                path: 'marketplace',
                children: [

                    {
                        path: '',
                        redirectTo: 'seller',
                        pathMatch: 'full'
                    },

                    {
                        path: 'seller',
                        loadComponent: () =>
                            import('./features/marketplace/listado/listado.component')
                                .then(m => m.ListadoMarketplaceComponent)
                    },

                    {
                        path: 'seller/nuevo',
                        loadComponent: () =>
                            import('./features/marketplace/registro/registro.component')
                                .then(m => m.RegistroMarketplaceComponent)
                    },
                    {
                        path: 'mercadolibre',
                        loadComponent: () =>
                            import('./features/mercadolibre/listar/listado.component')
                                .then(m => m.ListadoMercadoLibreComponent)
                    },

                    {
                        path: 'mercadolibre/nuevo',
                        loadComponent: () =>
                            import('./features/mercadolibre/registro/registro.component')
                                .then(m => m.RegistroMercadoLibreComponent)
                    },
                    {
                        path: 'ripley',
                        loadComponent: () =>
                            import('./features/ripley/listado/listado.component')
                                .then(m => m.ListadoRipleyComponent)
                    },
                    {
                        path: 'ripley/nuevo',
                        loadComponent: () =>
                            import('./features/ripley/registro/registro.component')
                                .then(m => m.RegistroRipleyComponent)
                    },

                ]
            },
            // ==================================
            // MODULO DE MOVIMIENTOS
            // ==================================

            {
                path: 'movimientos',
                loadComponent: () =>
                    import('./features/movimientos/listado/listado.component')
                        .then(m => m.ListadoComponent)
            },

            {
                path: 'movimientos/nuevo',
                loadComponent: () =>
                    import('./features/movimientos/registro/registro.component')
                        .then(m => m.RegistroComponent)
            },

            {
                path: 'movimientos/:id',
                loadComponent: () =>
                    import('./features/movimientos/detalle/detalle.component')
                        .then(m => m.DetalleComponent)
            },

            // ==================================
            // MODULO DE MARKETING
            // ==================================

            {
                path: 'marketing',
                pathMatch: 'full',
                redirectTo: 'marketing/sorteos'
            },

            {
                path: 'marketing/sorteos',
                loadComponent: () =>
                    import('./features/marketing/sorteos/sorteos.component')
                        .then(m => m.SorteosComponent)
            },
            // ==================================
            // MODULO DE ADMINISTRACION
            // ==================================

            {
                path: 'administracion',
                pathMatch: 'full',
                redirectTo: 'administracion/graficos'
            },

            {
                path: 'administracion/graficos',
                loadComponent: () =>
                    import('./features/administracion/graficos/graficos.component')
                        .then(m => m.GraficosComponent)
            },

            {
                path: 'administracion/reportes',
                loadComponent: () =>
                    import('./features/administracion/reportes/reportes.component')
                        .then(m => m.ReportesComponent)
            },

            {
                path: 'administracion/exportar',
                loadComponent: () =>
                    import('./features/administracion/exportar/exportar.component')
                        .then(m => m.ExportarComponent)
            },

            {
                path: 'administracion/consulta-series',
                loadComponent: () =>
                    import('./features/administracion/consulta-series/consulta-series.component')
                        .then(m => m.ConsultaSeriesComponent)
            }

        ]

    },


    // ==========================================
    // RUTA NO ENCONTRADA
    // ==========================================

    {
        path: '**',
        redirectTo: 'login'
    }

];
