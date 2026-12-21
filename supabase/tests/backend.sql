-- Run on the synthetic hosted database. All test mutations are rolled back.
begin;

do $$
declare
  acs1 uuid;
  acs2 uuid;
  gestora uuid;
  result jsonb;
  status_atual text;
  event_count integer;
begin
  if (select count(*) from public.busca_ativa) <> 15 then
    raise exception 'expected 15 synthetic patient records';
  end if;
  select id into acs1 from public.perfis_equipe where codigo_agente = 'ACS-01';
  select id into acs2 from public.perfis_equipe where codigo_agente = 'ACS-02';
  select id into gestora from public.perfis_equipe where codigo_agente = 'ENF-01';
  if acs1 is null or acs2 is null or gestora is null then
    raise exception 'expected three seeded demo profiles';
  end if;

  -- Establish the test state even after the demo has been used; rollback restores it.
  update public.busca_ativa set status_busca_ativa = 'Pendente', status_event_at = null
    where codigo_paciente = 'PAC-001';

  perform set_config('request.jwt.claim.sub', acs1::text, true);
  execute 'set local role authenticated';
  if (select count(codigo_paciente) from public.busca_ativa) <> 8 then
    raise exception 'ACS-01 should only see its 8 records';
  end if;
  if exists (select codigo_paciente from public.busca_ativa where microarea_id <> 'MICRO-01') then
    raise exception 'ACS-01 can see another microarea';
  end if;
  begin
    perform pin_demo from public.busca_ativa limit 1;
    raise exception 'PIN hash exposed';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.busca_ativa set status_busca_ativa = 'Atendimento concluido' where codigo_paciente = 'PAC-001';
    raise exception 'direct status write allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.registrar_visita('00000000-0000-4000-8000-000000000001', 'PAC-009', 'Contato realizado', 'Teste', false, '2026-12-20T10:00:00Z');
    raise exception 'cross-microarea write allowed';
  exception when insufficient_privilege then null;
  end;

  result := public.registrar_visita('00000000-0000-4000-8000-000000000002', 'PAC-001', 'Contato realizado', 'Teste fictício', true, '2026-12-20T10:00:00Z');
  result := public.registrar_visita('00000000-0000-4000-8000-000000000002', 'PAC-001', 'Contato realizado', 'Teste fictício', true, '2026-12-20T10:00:00Z');
  perform public.registrar_visita('00000000-0000-4000-8000-000000000003', 'PAC-001', 'Atendimento concluido', 'Teste fictício', false, '2026-12-20T11:00:00Z');
  perform public.registrar_visita('00000000-0000-4000-8000-000000000004', 'PAC-001', 'Tentativa sem sucesso', 'Teste fictício', true, '2026-12-20T12:00:00Z');
  select count(event_id) into event_count from public.historico_visitas where codigo_paciente = 'PAC-001' and event_id in ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004');
  select status_busca_ativa into status_atual from public.busca_ativa where codigo_paciente = 'PAC-001';
  if event_count <> 3 or status_atual <> 'Atendimento concluido' then
    raise exception 'idempotency or status precedence failed';
  end if;
  perform public.registrar_visita('00000000-0000-4000-8000-000000000007', 'PAC-001', 'Atendimento concluido', 'Teste fictício', true, '2026-12-20T09:00:00Z');
  if (select status_event_at from public.busca_ativa where codigo_paciente = 'PAC-001') is distinct from '2026-12-20T11:00:00Z'::timestamptz then
    raise exception 'older equal-rank event replaced a newer event';
  end if;
  begin
    perform public.registrar_visita('00000000-0000-4000-8000-000000000002', 'PAC-001', 'Tentativa sem sucesso', 'Teste diferente', true, '2026-12-20T10:00:00Z');
    raise exception 'event identifier reused with different payload';
  exception when unique_violation then null;
  end;
  begin
    delete from public.historico_visitas where event_id = '00000000-0000-4000-8000-000000000002';
    raise exception 'history deletion allowed';
  exception when insufficient_privilege then null;
  end;
  perform public.registrar_lembrete('00000000-0000-4000-8000-000000000005', 'PAC-001', 'DNA-HPV', 'Lembrete fictício');
  perform public.registrar_lembrete('00000000-0000-4000-8000-000000000005', 'PAC-001', 'DNA-HPV', 'Lembrete fictício');
  if (select count(id) from public.lembretes_simulados where id = '00000000-0000-4000-8000-000000000005') <> 1 then
    raise exception 'reminder idempotency failed';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', acs2::text, true);
  execute 'set local role authenticated';
  if (select count(codigo_paciente) from public.busca_ativa) <> 7 then
    raise exception 'ACS-02 should only see its 7 records';
  end if;
  if exists (select event_id from public.historico_visitas where codigo_paciente = 'PAC-001') then
    raise exception 'other microarea history exposed';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', gestora::text, true);
  execute 'set local role authenticated';
  if (select count(codigo_paciente) from public.busca_ativa) <> 15 then
    raise exception 'manager should see all records';
  end if;
  begin
    perform public.registrar_visita('00000000-0000-4000-8000-000000000006', 'PAC-001', 'Contato realizado', 'Teste', false, now());
    raise exception 'manager write allowed';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  begin
    perform codigo_paciente from public.busca_ativa limit 1;
    raise exception 'anonymous table access allowed';
  exception when insufficient_privilege then null;
  end;
  if public.jornada_paciente('PAC-001', '9999') is not null then
    raise exception 'invalid PIN accepted';
  end if;
  result := public.jornada_paciente('PAC-001', '1234');
  if result is null or result->>'codigo_paciente' <> 'PAC-001' or result ? 'pin_demo' or result ? 'microarea_id' or result ? 'observacao_curta' then
    raise exception 'patient journey restriction failed';
  end if;
  execute 'reset role';
end
$$;
rollback;
select 'backend RLS, RPC and synthetic data verified' as resultado;
