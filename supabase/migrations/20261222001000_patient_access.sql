-- Keep the fixed synthetic demonstration PINs separate from issued credentials.
-- Neither verifier is part of the team's column-level SELECT grant.
alter table public.busca_ativa add column pin_acesso text;

create function public.gerar_acesso_paciente(p_codigo_paciente text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  agente public.perfis_equipe%rowtype;
  paciente public.busca_ativa%rowtype;
  bytes bytea;
  pin text;
begin
  select * into agente from public.perfis_equipe where id = auth.uid();
  if not found then
    raise insufficient_privilege using message = 'Perfil de equipe não autorizado';
  end if;

  select * into paciente from public.busca_ativa
    where codigo_paciente = p_codigo_paciente
      and (agente.role = 'gestora' or microarea_id = agente.microarea_id)
    for update;
  if not found then
    raise insufficient_privilege using message = 'Paciente fora da área autorizada';
  end if;

  -- Generate a fresh six-digit PIN, including leading zeros, with secure randomness.
  -- Reject the previous PIN so a renewed credential always replaces it.
  loop
    bytes := extensions.gen_random_bytes(3);
    pin := lpad(((get_byte(bytes, 0) * 65536 + get_byte(bytes, 1) * 256 + get_byte(bytes, 2)) % 1000000)::text, 6, '0');
    exit when paciente.pin_acesso is null or paciente.pin_acesso <> extensions.crypt(pin, paciente.pin_acesso);
  end loop;

  update public.busca_ativa set pin_acesso = extensions.crypt(pin, extensions.gen_salt('bf'))
    where id = paciente.id;
  return jsonb_build_object('codigo_paciente', paciente.codigo_paciente, 'pin', pin);
end;
$$;

revoke all on function public.gerar_acesso_paciente(text) from public, anon, authenticated;
grant execute on function public.gerar_acesso_paciente(text) to authenticated;

create or replace function public.jornada_paciente(p_codigo_paciente text, p_pin_demo text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  jornada jsonb;
begin
  if p_codigo_paciente is null or p_codigo_paciente !~ '^PAC-[0-9]{3}$' or p_pin_demo is null or p_pin_demo !~ '^([0-9]{4}|[0-9]{6})$' then
    return null;
  end if;
  select jsonb_build_object('codigo_paciente', codigo_paciente, 'linha_cuidado', linha_cuidado, 'etapa_atual', etapa_atual,
    'indicador_janela', indicador_janela, 'status_busca_ativa', status_busca_ativa) into jornada
    from public.busca_ativa where codigo_paciente = p_codigo_paciente and
    case length(p_pin_demo)
      when 4 then pin_demo = extensions.crypt(p_pin_demo, pin_demo)
      when 6 then pin_acesso = extensions.crypt(p_pin_demo, pin_acesso)
    end;
  return jornada;
end;
$$;
