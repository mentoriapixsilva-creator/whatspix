# Operação em Produção: Login e Criação de Alunos (Supabase)

## Acesso do Administrador
- O login é exclusivo para o administrador configurado em `VITE_ADMIN_EMAIL`.
- Defina `VITE_USE_SUPABASE_AUTH=true` (já configurado em `.env.production`) para autenticação profissional via Supabase.
- Credenciais de demonstração foram removidas. Nenhum campo é auto-preenchido.

## Criação de Alunos pelo Admin
Para criar alunos com Supabase Auth (email/senha):
- Configure `.env` com:
  - `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (chave de service role)
- Inicie o mock API que faz proxy da criação no Supabase:
  - `npm run mock:server` (porta padrão `http://localhost:4000`)
- No painel Admin > Alunos, use o formulário “Novo Aluno”.
- O sistema valida email e senha, cria o usuário no Supabase, atribui role `aluno`, cria perfil básico e retorna confirmação visual.

## Monitoramento Contínuo
- O sistema registra heartbeats periódicos em `audit_logs` (produção) ou auditoria local (desenvolvimento).
- Erros relevantes são enviados ao mesmo mecanismo de auditoria.

## Fluxo do Aluno
- Após criado, o aluno pode fazer login com o email/senha definidos.
- O aluno acessa funcionalidades do perfil de aluno conforme as políticas de RLS.

## Tratamento de Erros e Logs
- Erros são exibidos no formulário.
- Operações administrativas são registradas em auditoria local; em produção há inserção em `public.audit_logs`.