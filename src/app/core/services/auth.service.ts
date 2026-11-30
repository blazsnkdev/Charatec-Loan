import {inject,Injectable} from '@angular/core';
import {SupabaseService} from './supabase.service';
@Injectable({providedIn:'root'}) export class AuthService {
 private client=inject(SupabaseService).client;
 async login(email:string,password:string){const {error}=await this.client.auth.signInWithPassword({email,password});if(error)throw error;if(!await this.autorizado()){await this.salir();throw new Error('Cuenta no autorizada para Charatec.');}}
 async autorizado(){const {data,error}=await this.client.rpc('es_operador');return !error&&data===true;}
 async salir(){await this.client.auth.signOut();}
}
