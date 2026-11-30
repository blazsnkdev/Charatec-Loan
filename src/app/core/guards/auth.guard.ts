import {inject} from '@angular/core';import {CanActivateFn,Router} from '@angular/router';import {AuthService} from '../services/auth.service';
export const authGuard:CanActivateFn=async()=>{const a=inject(AuthService),r=inject(Router);return await a.autorizado()?true:r.createUrlTree(['/login']);};
