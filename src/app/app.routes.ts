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

export const routes:
    Routes =
    [
        {
            path: 'login', loadComponent: () => import('./features/auth/login/login.component')
                .then(m => m.LoginComponent)
        },
        {
            path: 'recepcion/:token', loadComponent: () => import('./features/recepcion/recepcion.component')
                .then(m => m.RecepcionComponent)
        },
        {
            path: '', canActivate: [authGuard], loadComponent: () => import('./layout/main-layout/main-layout.component')
                .then(m => m.MainLayoutComponent),
            children: [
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
                {
                    path: '', pathMatch: 'full', redirectTo: 'ventas'
                },
                {
                    path: 'movimientos', loadComponent: () => import('./features/movimientos/listado/listado.component').then(m => m.ListadoComponent)
                }, { path: 'movimientos/nuevo', loadComponent: () => import('./features/movimientos/registro/registro.component').then(m => m.RegistroComponent) }, { path: 'movimientos/:id', loadComponent: () => import('./features/movimientos/detalle/detalle.component').then(m => m.DetalleComponent) }]
        }, { path: '**', redirectTo: 'login' }];
