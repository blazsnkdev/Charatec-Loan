-- Ejecutar en un proyecto nuevo. No ejecutar en la BD B2B.
create table public.operadores (id uuid primary key references auth.users(id) on delete cascade);
alter table public.operadores enable row level security;
revoke all on public.operadores from anon,authenticated;
create function public.es_operador() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.operadores where id=auth.uid()); $$;
revoke all on function public.es_operador() from public;
grant execute on function public.es_operador() to authenticated;
create table public.movimientos (
 id uuid primary key default gen_random_uuid(), numero bigint generated always as identity unique,
 tipo text not null check(tipo in ('PASE','PRESTAMO','VENTA')),
 emisor text not null check(emisor in ('CHARATEC','CORPORACION CHARATEC E.I.R.L.')),
 receptor text not null check(receptor in ('GORANTEX','YUYATEC','CORPORACION YAGUNO','MAKINON')),
 responsable text not null, observaciones text not null default '', items jsonb not null,
 firma_entrega jsonb not null, creado_at timestamptz not null default now(), creado_por uuid not null references auth.users(id),
 token text not null unique default (replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','')),
 vence_at timestamptz not null default now()+interval '7 days', recibido_at timestamptz, recibido_por text, firma_recepcion jsonb, observacion_recepcion text
);
alter table public.movimientos enable row level security;
revoke all on public.movimientos from anon,authenticated;
grant select on public.movimientos to authenticated;
create policy lectura_operadores on public.movimientos for select to authenticated using (public.es_operador());
create function public.firma_valida(f jsonb) returns boolean language plpgsql immutable set search_path='' as $$
declare s jsonb; p jsonb; begin
 if f is null or jsonb_typeof(f)<>'array' then return false; end if;
 if jsonb_array_length(f) not between 1 and 50 or octet_length(f::text)>500000 then return false; end if;
 for s in select value from jsonb_array_elements(f) loop
  if jsonb_typeof(s)<>'array' then return false; end if;
  if jsonb_array_length(s) not between 2 and 1000 then return false; end if;
  for p in select value from jsonb_array_elements(s) loop
   if jsonb_typeof(p)<>'array' then return false; end if;
   if jsonb_array_length(p)<>2 or jsonb_typeof(p->0)<>'number' or jsonb_typeof(p->1)<>'number' then return false; end if;
   if (p->>0)::numeric not between 0 and 800 or (p->>1)::numeric not between 0 and 220 then return false; end if;
  end loop;
 end loop; return true; end; $$;
revoke all on function public.firma_valida(jsonb) from public;
create function public.crear_movimiento(p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare i jsonb; s jsonb; cantidad integer; precio numeric; series text[]:='{}'; serie text; resultado uuid; begin
 if not public.es_operador() then raise exception 'No autorizado'; end if;
 if p is null or octet_length(p::text)>600000 then raise exception 'Datos inválidos'; end if;
 if coalesce(length(trim(p->>'responsable')),0) not between 2 and 100 or length(coalesce(p->>'observaciones',''))>1000 or not public.firma_valida(p->'firma_entrega') then raise exception 'Responsable, observaciones o firma inválidos'; end if;
 if jsonb_typeof(p->'items') is distinct from 'array' then raise exception 'Equipos inválidos'; end if;
 if jsonb_array_length(p->'items') not between 1 and 50 then raise exception 'Máximo 50 filas'; end if;
 for i in select value from jsonb_array_elements(p->'items') loop
  if coalesce(length(trim(i->>'nombre')),0) not between 2 and 200 or jsonb_typeof(i->'cantidad') is distinct from 'number' or jsonb_typeof(i->'precio') is distinct from 'number' then raise exception 'Equipo inválido'; end if;
  if (i->>'cantidad')::numeric <> trunc((i->>'cantidad')::numeric) or (i->>'cantidad')::numeric not between 1 and 100 then raise exception 'Cantidad inválida'; end if;
  cantidad:=(i->>'cantidad')::integer; precio:=(i->>'precio')::numeric;
  if precio not between 0 and 1000000 or precio<>round(precio,2) or jsonb_typeof(i->'series') is distinct from 'array' then raise exception 'Precio o series inválidos'; end if;
  if jsonb_array_length(i->'series')<>cantidad then raise exception 'Una serie por unidad'; end if;
  for s in select value from jsonb_array_elements(i->'series') loop
   if jsonb_typeof(s)<>'string' then raise exception 'Serie inválida'; end if;
   serie:=upper(trim(s #>> '{}'));
   if length(serie) not between 1 and 100 or serie=any(series) then raise exception 'Serie vacía o duplicada'; end if;
   series:=array_append(series,serie);
  end loop;
 end loop;
 insert into public.movimientos(tipo,emisor,receptor,responsable,observaciones,items,firma_entrega,creado_por) values(p->>'tipo',p->>'emisor',p->>'receptor',trim(p->>'responsable'),coalesce(p->>'observaciones',''),p->'items',p->'firma_entrega',auth.uid()) returning id into resultado;
 return resultado; end; $$;
revoke all on function public.crear_movimiento(jsonb) from public;
grant execute on function public.crear_movimiento(jsonb) to authenticated;
create function public.consultar_recepcion(t text) returns jsonb language sql stable security definer set search_path='' as $$
 select to_jsonb(m)-'token'-'creado_por' from public.movimientos m where length(t)=64 and m.token=t and m.vence_at>now(); $$;
revoke all on function public.consultar_recepcion(text) from public;
grant execute on function public.consultar_recepcion(text) to anon,authenticated;
create function public.confirmar_recepcion(t text,nombre text,firma jsonb,observacion text) returns jsonb language plpgsql security definer set search_path='' as $$
declare m public.movimientos; begin
 if coalesce(length(trim(nombre)),0) not between 2 and 100 or length(coalesce(observacion,''))>1000 or not public.firma_valida(firma) then raise exception 'Nombre o firma inválidos'; end if;
 update public.movimientos set recibido_at=now(),recibido_por=trim(nombre),firma_recepcion=firma,observacion_recepcion=coalesce(observacion,'') where length(t)=64 and token=t and vence_at>now() and recibido_at is null returning * into m;
 if not found then raise exception 'Enlace inválido, vencido o ya confirmado'; end if;
 return to_jsonb(m)-'token'-'creado_por'; end; $$;
revoke all on function public.confirmar_recepcion(text,text,jsonb,text) from public;
grant execute on function public.confirmar_recepcion(text,text,jsonb,text) to anon,authenticated;
