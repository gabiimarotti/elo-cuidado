create extension if not exists pgcrypto with schema extensions;

create table public.perfis_equipe (
  id uuid primary key references auth.users(id) on delete cascade,
  codigo_agente text not null unique check (codigo_agente ~ '^(ACS|ENF)-[0-9]{2}$'),
  role text not null check (role in ('acs', 'gestora')),
  microarea_id text not null,
  ubs_nome text not null default 'UBS Modelo Centro',
  check ((role = 'acs' and microarea_id ~ '^MICRO-[0-9]{2}$') or
         (role = 'gestora' and microarea_id = 'TODAS'))
);

create table public.busca_ativa (
  id uuid primary key default gen_random_uuid(),
  codigo_paciente text not null unique check (codigo_paciente ~ '^PAC-[0-9]{3}$'),
  pin_demo text not null,
  faixa_etaria text not null,
  microarea_id text not null check (microarea_id ~ '^MICRO-[0-9]{2}$'),
  linha_cuidado text not null check (linha_cuidado in ('DNA-HPV', 'Pre-Natal', 'Puerperio')),
  indicador_janela text not null,
  etapa_atual text not null,
  prioridade text not null check (prioridade in ('Alta', 'Media', 'Em dia')),
  status_busca_ativa text not null default 'Pendente' check (status_busca_ativa in ('Pendente', 'Tentativa sem sucesso', 'Contato realizado', 'Atendimento concluido')),
  status_event_at timestamptz,
  updated_at timestamptz not null default now()
);
create index busca_ativa_microarea_idx on public.busca_ativa (microarea_id);

create table public.historico_visitas (
  event_id uuid primary key,
  codigo_paciente text not null references public.busca_ativa(codigo_paciente),
  microarea_id text not null,
  codigo_agente text not null references public.perfis_equipe(codigo_agente),
  novo_status text not null check (novo_status in ('Tentativa sem sucesso', 'Contato realizado', 'Atendimento concluido')),
  observacao_curta text not null default '' check (char_length(observacao_curta) <= 240),
  origem_offline boolean not null default false,
  created_at_device timestamptz not null,
  synced_at timestamptz not null default now()
);
create index historico_visitas_microarea_idx on public.historico_visitas (microarea_id);
create index historico_visitas_paciente_data_idx on public.historico_visitas (codigo_paciente, created_at_device desc);

create table public.lembretes_simulados (
  id uuid primary key,
  codigo_paciente text not null references public.busca_ativa(codigo_paciente),
  microarea_id text not null,
  codigo_agente text not null references public.perfis_equipe(codigo_agente),
  tipo_mensagem text not null check (tipo_mensagem in ('DNA-HPV', 'Pre-Natal', 'Puerperio')),
  conteudo_previa text not null check (char_length(conteudo_previa) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index lembretes_microarea_idx on public.lembretes_simulados (microarea_id);

alter table public.perfis_equipe enable row level security;
alter table public.busca_ativa enable row level security;
alter table public.historico_visitas enable row level security;
alter table public.lembretes_simulados enable row level security;

revoke all on public.perfis_equipe, public.busca_ativa, public.historico_visitas, public.lembretes_simulados from public, anon, authenticated;
grant select on public.perfis_equipe, public.historico_visitas, public.lembretes_simulados to authenticated;
-- A equipe pode consultar os campos operacionais, mas não o verificador do PIN.
grant select (id, codigo_paciente, faixa_etaria, microarea_id, linha_cuidado, indicador_janela, etapa_atual, prioridade, status_busca_ativa, status_event_at, updated_at) on public.busca_ativa to authenticated;
grant all on public.perfis_equipe, public.busca_ativa, public.historico_visitas, public.lembretes_simulados to service_role;

create policy perfis_proprio on public.perfis_equipe for select to authenticated
  using (id = (select auth.uid()));

create policy busca_por_microarea on public.busca_ativa for select to authenticated
  using (exists (select 1 from public.perfis_equipe p where p.id = (select auth.uid()) and (p.role = 'gestora' or p.microarea_id = busca_ativa.microarea_id)));

create policy visitas_por_microarea on public.historico_visitas for select to authenticated
  using (exists (select 1 from public.perfis_equipe p where p.id = (select auth.uid()) and (p.role = 'gestora' or p.microarea_id = historico_visitas.microarea_id)));

create policy lembretes_por_microarea on public.lembretes_simulados for select to authenticated
  using (exists (select 1 from public.perfis_equipe p where p.id = (select auth.uid()) and (p.role = 'gestora' or p.microarea_id = lembretes_simulados.microarea_id)));

-- Escritas passam exclusivamente pelas RPCs transacionais, que derivam identidade e território da sessão.
create function public.registrar_visita(
  p_event_id uuid,
  p_codigo_paciente text,
  p_novo_status text,
  p_observacao_curta text,
  p_origem_offline boolean,
  p_created_at_device timestamptz
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  agente public.perfis_equipe%rowtype;
  paciente public.busca_ativa%rowtype;
  evento public.historico_visitas%rowtype;
  nivel_atual integer;
  nivel_novo integer;
begin
  select * into agente from public.perfis_equipe where id = auth.uid();
  if not found or agente.role <> 'acs' then
    raise insufficient_privilege using message = 'Somente ACS autorizado pode registrar visitas';
  end if;
  select * into paciente from public.busca_ativa where codigo_paciente = p_codigo_paciente and microarea_id = agente.microarea_id for update;
  if not found then
    raise insufficient_privilege using message = 'Registro fora da microárea autorizada';
  end if;
  if p_event_id is null or p_created_at_device is null or p_origem_offline is null or
     p_novo_status is null or p_novo_status not in ('Tentativa sem sucesso', 'Contato realizado', 'Atendimento concluido') or
     char_length(coalesce(p_observacao_curta, '')) > 240 then
    raise invalid_parameter_value using message = 'Dados da visita inválidos';
  end if;

  insert into public.historico_visitas (event_id, codigo_paciente, microarea_id, codigo_agente, novo_status, observacao_curta, origem_offline, created_at_device)
    values (p_event_id, paciente.codigo_paciente, paciente.microarea_id, agente.codigo_agente, p_novo_status, coalesce(p_observacao_curta, ''), p_origem_offline, p_created_at_device)
    on conflict (event_id) do nothing returning * into evento;

  if not found then
    select * into evento from public.historico_visitas where event_id = p_event_id;
    if evento.codigo_paciente is distinct from paciente.codigo_paciente or evento.codigo_agente is distinct from agente.codigo_agente or
       evento.novo_status is distinct from p_novo_status or evento.observacao_curta is distinct from coalesce(p_observacao_curta, '') or
       evento.origem_offline is distinct from p_origem_offline or evento.created_at_device is distinct from p_created_at_device then
      raise unique_violation using message = 'Identificador de evento já utilizado para outra visita';
    end if;
  else
    nivel_atual := case paciente.status_busca_ativa when 'Atendimento concluido' then 4 when 'Contato realizado' then 3 when 'Tentativa sem sucesso' then 2 else 1 end;
    nivel_novo := case p_novo_status when 'Atendimento concluido' then 4 when 'Contato realizado' then 3 else 2 end;
    if nivel_novo > nivel_atual or (nivel_novo = nivel_atual and (paciente.status_event_at is null or p_created_at_device > paciente.status_event_at)) then
      update public.busca_ativa set status_busca_ativa = p_novo_status, status_event_at = p_created_at_device, updated_at = now()
        where id = paciente.id returning * into paciente;
    end if;
  end if;
  return jsonb_build_object('event_id', evento.event_id, 'synced_at', evento.synced_at, 'status_busca_ativa', paciente.status_busca_ativa);
end;
$$;

create function public.registrar_lembrete(p_id uuid, p_codigo_paciente text, p_tipo_mensagem text, p_conteudo_previa text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  agente public.perfis_equipe%rowtype;
  paciente public.busca_ativa%rowtype;
  lembrete public.lembretes_simulados%rowtype;
begin
  select * into agente from public.perfis_equipe where id = auth.uid();
  if not found or agente.role <> 'acs' then
    raise insufficient_privilege using message = 'Somente ACS autorizado pode registrar lembretes';
  end if;
  select * into paciente from public.busca_ativa where codigo_paciente = p_codigo_paciente and microarea_id = agente.microarea_id;
  if not found then
    raise insufficient_privilege using message = 'Registro fora da microárea autorizada';
  end if;
  insert into public.lembretes_simulados (id, codigo_paciente, microarea_id, codigo_agente, tipo_mensagem, conteudo_previa)
    values (p_id, paciente.codigo_paciente, paciente.microarea_id, agente.codigo_agente, p_tipo_mensagem, p_conteudo_previa)
    on conflict (id) do nothing returning * into lembrete;
  if not found then
    select * into lembrete from public.lembretes_simulados where id = p_id;
    if lembrete.codigo_paciente is distinct from paciente.codigo_paciente or lembrete.codigo_agente is distinct from agente.codigo_agente or
       lembrete.tipo_mensagem is distinct from p_tipo_mensagem or lembrete.conteudo_previa is distinct from p_conteudo_previa then
      raise unique_violation using message = 'Identificador já utilizado para outro lembrete';
    end if;
  end if;
  return jsonb_build_object('id', lembrete.id, 'created_at', lembrete.created_at);
end;
$$;

create function public.jornada_paciente(p_codigo_paciente text, p_pin_demo text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  jornada jsonb;
begin
  if p_codigo_paciente is null or p_codigo_paciente !~ '^PAC-[0-9]{3}$' or p_pin_demo is null or p_pin_demo !~ '^[0-9]{4}$' then
    return null;
  end if;
  select jsonb_build_object('codigo_paciente', codigo_paciente, 'linha_cuidado', linha_cuidado, 'etapa_atual', etapa_atual,
    'indicador_janela', indicador_janela, 'status_busca_ativa', status_busca_ativa) into jornada
    from public.busca_ativa where codigo_paciente = p_codigo_paciente and pin_demo = extensions.crypt(p_pin_demo, pin_demo);
  return jornada;
end;
$$;

revoke all on function public.registrar_visita(uuid, text, text, text, boolean, timestamptz) from public, anon, authenticated;
revoke all on function public.registrar_lembrete(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.jornada_paciente(text, text) from public, anon, authenticated;
grant execute on function public.registrar_visita(uuid, text, text, text, boolean, timestamptz) to authenticated;
grant execute on function public.registrar_lembrete(uuid, text, text, text) to authenticated;
grant execute on function public.jornada_paciente(text, text) to anon, authenticated;
