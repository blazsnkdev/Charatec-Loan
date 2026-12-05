import { Injectable, inject } from '@angular/core';

import { SupabaseService } from './supabase.service';

import {
  Sorteo,
  ClienteRuleta,
  CrearSorteo
} from '../models/sorteo.model';

@Injectable({
  providedIn: 'root'
})
export class SorteosService {

  private readonly supabase = inject(SupabaseService);

  // ==========================================
  // LISTAR SORTEOS
  // ==========================================

  async listarSorteos(): Promise<Sorteo[]> {

    const { data, error } = await this.supabase.client
      .from('sorteos')
      .select('*')
      .order('id', { ascending: false });

    if (error) throw error;

    return data ?? [];
  }

  // ==========================================
  // CREAR SORTEO
  // ==========================================

  async crearSorteo(payload: CrearSorteo): Promise<Sorteo> {

    const { data, error } = await this.supabase.client
      .from('sorteos')
      .insert({
        nombre: payload.nombre.trim(),
        duracion_segundos: 20
      })
      .select()
      .single();

    if (error) throw error;

    return data;
  }

  // ==========================================
  // OBTENER SORTEO
  // ==========================================

  async obtenerSorteo(id: number): Promise<Sorteo> {

    const { data, error } = await this.supabase.client
      .from('sorteos')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    return data;
  }

  // ==========================================
  // ACTUALIZAR NOMBRE
  // ==========================================

  async actualizarNombre(
    id: number,
    nombre: string
  ): Promise<void> {

    const { error } = await this.supabase.client
      .from('sorteos')
      .update({
        nombre: nombre.trim()
      })
      .eq('id', id);

    if (error) throw error;
  }

  // ==========================================
  // ACTUALIZAR DURACION
  // ==========================================

  async actualizarDuracion(
    id: number,
    duracion: number
  ): Promise<void> {

    const { error } = await this.supabase.client
      .from('sorteos')
      .update({
        duracion_segundos: duracion
      })
      .eq('id', id);

    if (error) throw error;
  }

  // ==========================================
  // ELIMINAR SORTEO
  // ==========================================

  async eliminarSorteo(id: number): Promise<void> {

    const { error } = await this.supabase.client
      .from('sorteos')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // ==========================================
  // LISTAR PARTICIPANTES
  // ==========================================

  async listarParticipantes(
    sorteoId: number
  ): Promise<ClienteRuleta[]> {

    const participantes: ClienteRuleta[] = [];

    const limite = 500;

    let desde = 0;

    while (true) {

      const { data, error } = await this.supabase.client
        .from('clientes_ruleta')
        .select('*')
        .eq('sorteo_id', sorteoId)
        .order('id', { ascending: false })
        .range(desde, desde + limite - 1);

      if (error) throw error;

      const registros = data ?? [];

      participantes.push(...registros);

      if (registros.length < limite) break;

      desde += limite;
    }

    return participantes;
  }

  // ==========================================
  // CONTAR PARTICIPANTES
  // ==========================================

  async contarParticipantes(
    sorteoId: number
  ): Promise<number> {

    const { count, error } = await this.supabase.client
      .from('clientes_ruleta')
      .select('id', {
        count: 'exact',
        head: true
      })
      .eq('sorteo_id', sorteoId);

    if (error) throw error;

    return count ?? 0;
  }

  // ==========================================
  // IMPORTAR PARTICIPANTES
  // ==========================================

  async importarParticipantes(
    sorteoId: number,
    nombres: string[]
  ): Promise<void> {

    const { error } = await this.supabase.client
      .rpc('reemplazar_clientes_ruleta', {
        p_sorteo_id: sorteoId,
        p_nombres: nombres
      });

    if (error) throw error;
  }

  // ==========================================
  // ELIMINAR PARTICIPANTE INDIVIDUAL
  // ==========================================

  async eliminarParticipante(
    id: number
  ): Promise<void> {

    const { error } = await this.supabase.client
      .from('clientes_ruleta')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // ==========================================
  // LIMPIAR RULETA
  // ==========================================

  async limpiarParticipantes(
    sorteoId: number
  ): Promise<void> {

    const { error } = await this.supabase.client
      .from('clientes_ruleta')
      .delete()
      .eq('sorteo_id', sorteoId);

    if (error) throw error;
  }

}