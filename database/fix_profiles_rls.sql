-- Corrigir políticas RLS da tabela profiles para permitir que admin crie perfis

-- Adicionar política para permitir que admin insira perfis
do $$ begin
  begin
    create policy "profiles_insert_admin" on public.profiles
      for insert with check (public.is_admin());
  exception when others then null; end;
end $$;

-- Adicionar política para permitir que admin atualize qualquer perfil
do $$ begin
  begin
    create policy "profiles_update_admin" on public.profiles
      for update using (public.is_admin()) with check (public.is_admin());
  exception when others then null; end;
end $$;