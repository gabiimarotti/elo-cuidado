-- Run against the isolated local stack. All credential changes are rolled back.
begin;

do $$
declare
  acs1 uuid := (select id from public.perfis_equipe where codigo_agente = 'ACS-01');
  gestora uuid := (select id from public.perfis_equipe where codigo_agente = 'ENF-01');
  issued jsonb;
  previous_pin text;
  new_pin text;
begin
  if acs1 is null or gestora is null then
    raise exception 'local demo profiles must be seeded';
  end if;
  perform set_config('request.jwt.claim.sub', acs1::text, true);
  execute 'set local role authenticated';
  issued := public.gerar_acesso_paciente('PAC-001');
  previous_pin := issued->>'pin';
  if issued->>'codigo_paciente' is distinct from 'PAC-001' or previous_pin is null or previous_pin !~ '^[0-9]{6}$' then
    raise exception 'issuance must return a six-digit PIN for the selected patient';
  end if;
  if public.jornada_paciente('PAC-001', previous_pin)->>'codigo_paciente' is distinct from 'PAC-001' then
    raise exception 'generated PIN cannot open the patient journey';
  end if;
  if public.jornada_paciente('PAC-002', previous_pin) is not null then
    raise exception 'generated PIN accepted for another patient';
  end if;
  begin
    perform public.gerar_acesso_paciente('PAC-009');
    raise exception 'ACS issued out-of-area access';
  exception when insufficient_privilege then null;
  end;
  begin
    perform pin_acesso from public.busca_ativa limit 1;
    raise exception 'generated credential hash exposed';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', gestora::text, true);
  execute 'set local role authenticated';
  issued := public.gerar_acesso_paciente('PAC-001');
  new_pin := issued->>'pin';
  if new_pin = previous_pin or public.jornada_paciente('PAC-001', previous_pin) is not null then
    raise exception 'renewal did not invalidate previously issued access';
  end if;
  if public.jornada_paciente('PAC-001', new_pin)->>'codigo_paciente' is distinct from 'PAC-001' then
    raise exception 'replacement PIN cannot open journey';
  end if;
  if public.jornada_paciente('PAC-001', '1234')->>'codigo_paciente' is distinct from 'PAC-001' then
    raise exception 'synthetic demo shortcut stopped working';
  end if;
  if public.gerar_acesso_paciente('PAC-009')->>'codigo_paciente' is distinct from 'PAC-009' then
    raise exception 'manager cannot issue access in the second microarea';
  end if;
  execute 'reset role';

  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
  if public.jornada_paciente('PAC-001', new_pin)->>'codigo_paciente' is distinct from 'PAC-001' then
    raise exception 'patient without team session cannot open journey';
  end if;
  begin
    perform public.gerar_acesso_paciente('PAC-001');
    raise exception 'anonymous access issuance allowed';
  exception when insufficient_privilege then null;
  end;
  execute 'reset role';
end
$$;
rollback;
select 'patient access issuance, renewal and permissions verified' as resultado;
