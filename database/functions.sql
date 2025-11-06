-- Helper: checar se o usuário atual é admin
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = auth.uid() and ur.role = 'admin'
  );
$$;

-- Trigger genérico para atualizar updated_at
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;$$;

-- Aplicar trigger em tabelas com updated_at
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='courses' and column_name='updated_at') then
    begin create trigger trg_courses_updated before update on public.courses for each row execute procedure public.touch_updated_at(); exception when others then null; end;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='modules' and column_name='updated_at') then
    begin create trigger trg_modules_updated before update on public.modules for each row execute procedure public.touch_updated_at(); exception when others then null; end;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='lessons' and column_name='updated_at') then
    begin create trigger trg_lessons_updated before update on public.lessons for each row execute procedure public.touch_updated_at(); exception when others then null; end;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='offers' and column_name='updated_at') then
    begin create trigger trg_offers_updated before update on public.offers for each row execute procedure public.touch_updated_at(); exception when others then null; end;
  end if;
end $$;