-- Registros exclusivamente sintéticos. Os PINs ficam como hashes bcrypt, nunca em claro na tabela.
insert into public.busca_ativa (codigo_paciente, pin_demo, faixa_etaria, microarea_id, linha_cuidado, indicador_janela, etapa_atual, prioridade, status_busca_ativa)
select codigo, extensions.crypt(pin, extensions.gen_salt('bf')), faixa, microarea, linha, indicador, etapa, prioridade, status
from (values
  ('PAC-001','1234','25-34','MICRO-01','DNA-HPV','Janela de rastreamento aberta','Exame a agendar','Alta','Pendente'),
  ('PAC-002','1002','18-24','MICRO-01','Pre-Natal','11ª semana sem 1ª consulta','0 de 7 consultas registradas','Alta','Pendente'),
  ('PAC-003','1003','25-34','MICRO-01','Puerperio','Dia 5 de 7 sem visita registrada','Visita puerperal pendente','Alta','Pendente'),
  ('PAC-004','1004','35-44','MICRO-01','DNA-HPV','Exame agendado','Comparecimento pendente','Media','Contato realizado'),
  ('PAC-005','1005','25-34','MICRO-01','Pre-Natal','Próxima consulta prevista em 5 dias','4 de 7 consultas registradas','Media','Contato realizado'),
  ('PAC-006','1006','18-24','MICRO-01','Puerperio','Retorno tardio pendente até 42 dias','Visita inicial registrada','Media','Pendente'),
  ('PAC-007','1007','45-54','MICRO-01','DNA-HPV','Rastreamento e retorno concluídos','Exame realizado','Em dia','Atendimento concluido'),
  ('PAC-008','1008','25-34','MICRO-01','Pre-Natal','Consultas no cronograma','5 de 7 consultas registradas','Em dia','Contato realizado'),
  ('PAC-009','1009','55-64','MICRO-02','DNA-HPV','Retorno de resultado pendente','Exame realizado, retorno a agendar','Alta','Tentativa sem sucesso'),
  ('PAC-010','1010','25-34','MICRO-02','Pre-Natal','13ª semana sem 1ª consulta','0 de 7 consultas registradas','Alta','Pendente'),
  ('PAC-011','1011','35-44','MICRO-02','Puerperio','Dia 3 de 7 sem visita registrada','Visita puerperal pendente','Alta','Pendente'),
  ('PAC-012','1012','25-34','MICRO-02','DNA-HPV','Exame agendado','Comparecimento pendente','Media','Contato realizado'),
  ('PAC-013','1013','18-24','MICRO-02','Pre-Natal','Próxima consulta prevista em 7 dias','2 de 7 consultas registradas','Media','Pendente'),
  ('PAC-014','1014','25-34','MICRO-02','Puerperio','Visita registrada no dia 4','Visita puerperal concluída','Em dia','Atendimento concluido'),
  ('PAC-015','1015','45-54','MICRO-02','DNA-HPV','Rastreamento e retorno concluídos','Exame e retorno realizados','Em dia','Atendimento concluido')
) as demo(codigo, pin, faixa, microarea, linha, indicador, etapa, prioridade, status)
on conflict (codigo_paciente) do nothing;
