create table conjuntos(id bigint generated always as identity primary key, nombre text not null, direccion text not null default '');
create table perfiles(id uuid primary key references auth.users on delete cascade, rol text not null default 'pendiente' check (rol in ('pendiente','administrador','equipo')), conjunto_id bigint references conjuntos);
create table solicitudes(id bigint generated always as identity primary key, conjunto_id bigint not null references conjuntos, material text not null, fecha timestamptz not null, notas text default '', estado text not null default 'Recibida' check (estado in ('Recibida','En gestión','Atendida','Rechazada')), foto_antes text, foto_despues text, peso numeric check (peso>0), comision integer not null default 0, pago_solicitado boolean not null default false, atendida_por uuid references auth.users);

create function nuevo_perfil() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into perfiles(id) values(new.id); return new; end $$;
create trigger al_registrarse after insert on auth.users for each row execute function nuevo_perfil();
create function mi_rol() returns text language sql stable security definer set search_path=public as $$ select rol from perfiles where id=auth.uid() $$;
create function mi_conjunto() returns bigint language sql stable security definer set search_path=public as $$ select conjunto_id from perfiles where id=auth.uid() $$;

alter table conjuntos enable row level security;
alter table perfiles enable row level security;
alter table solicitudes enable row level security;
create policy p1 on perfiles for select using (id=auth.uid());
create policy c1 on conjuntos for select using (mi_rol()='equipo' or id=mi_conjunto());
create policy c2 on conjuntos for update using (mi_rol()='administrador' and id=mi_conjunto());
create policy s1 on solicitudes for select using ((mi_rol()='administrador' and conjunto_id=mi_conjunto()) or (mi_rol()='equipo' and (estado='Recibida' or atendida_por=auth.uid())));
create policy s2 on solicitudes for insert with check (mi_rol()='administrador' and conjunto_id=mi_conjunto());
revoke insert, update, delete on solicitudes from anon, authenticated;
grant insert (conjunto_id,material,fecha,notas,foto_antes) on solicitudes to authenticated;

create function cambiar_estado(p_id bigint, p_estado text) returns void language plpgsql security definer set search_path=public as $$
begin
  if mi_rol() is distinct from 'equipo' or p_estado not in ('En gestión','Rechazada') then raise exception 'No autorizado'; end if;
  update solicitudes set estado=p_estado, atendida_por=auth.uid() where id=p_id and estado='Recibida';
  if not found then raise exception 'La solicitud ya fue gestionada'; end if;
end $$;
-- Comisión de ejemplo: $200 COP por kg. Cámbienla según su modelo.
create function cerrar_solicitud(p_id bigint, p_peso numeric, p_foto text) returns void language plpgsql security definer set search_path=public as $$
begin
  update solicitudes set estado='Atendida', peso=p_peso, foto_despues=p_foto, comision=round(p_peso*200) where id=p_id and estado='En gestión' and atendida_por=auth.uid() and mi_rol()='equipo';
  if not found then raise exception 'No se pudo cerrar'; end if;
end $$;
create function solicitar_pago() returns void language sql security definer set search_path=public as $$
  update solicitudes set pago_solicitado=true where atendida_por=auth.uid() and estado='Atendida' and mi_rol()='equipo' $$;

insert into storage.buckets(id,name,public) values('fotos','fotos',false);
create policy f1 on storage.objects for insert to authenticated with check (bucket_id='fotos' and public.mi_rol()<>'pendiente' and (storage.foldername(name))[1]=auth.uid()::text);
create policy f2 on storage.objects for select to authenticated using (bucket_id='fotos' and ((storage.foldername(name))[1]=auth.uid()::text or exists(select 1 from public.solicitudes s where s.foto_antes=objects.name or s.foto_despues=objects.name)));
