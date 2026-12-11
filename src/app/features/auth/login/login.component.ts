import { Component, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';

import { Router } from '@angular/router';

import {
    MatFormFieldModule
} from '@angular/material/form-field';

import {
    MatInputModule
} from '@angular/material/input';

import {
    MatButtonModule
} from '@angular/material/button';

import {
    AuthService
} from '../../../core/services/auth.service';

@Component({

    imports: [
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule
    ],

    template: `

        <main class="login island">

            <div class="eyebrow">

                ACCESO INTERNO

            </div>

            <h1>Iniciar sesión</h1>

            <p>Panel administrativo Charatec.</p>

            <form (ngSubmit)="entrar()">

                <mat-form-field appearance="outline">

                    <mat-label>Correo</mat-label>

                    <input
                        matInput
                        type="email"
                        name="email"
                        [(ngModel)]="email"
                        required>

                </mat-form-field>

                <mat-form-field appearance="outline">

                    <mat-label>Contraseña</mat-label>

                    <input
                        matInput
                        type="password"
                        name="password"
                        [(ngModel)]="password"
                        required>

                </mat-form-field>

                @if (error) {

                    <p class="error">
                        {{ error }}
                    </p>

                }

                <button
                    mat-flat-button
                    class="primary"
                    [disabled]="busy || !email || !password">

                    {{ busy ? 'Ingresando…' : 'Ingresar' }}

                </button>

            </form>

        </main>

    `

})
export class LoginComponent {

    email = '';

    password = '';

    busy = false;

    error = '';

    private readonly a = inject(AuthService);

    private readonly r = inject(Router);


    async entrar(): Promise<void> {

        if (this.busy) return;

        this.busy = true;

        this.error = '';

        try {

            await this.a.login(
                this.email,
                this.password
            );


            // USUARIO MARKETING

            if (this.a.esMarketing()) {

                await this.r.navigateByUrl(
                    '/marketing/sorteos'
                );

                return;

            }


            // OPERADOR NORMAL

            await this.r.navigateByUrl(
                '/calendario'
            );

        } catch (e) {

            this.error = (e as Error).message;

        } finally {

            this.busy = false;

        }

    }

}