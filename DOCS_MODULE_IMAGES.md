# Imagens de Capa dos Módulos

Esta versão introduz o componente `ModuleCoverImage`, que garante exibição consistente de capas para todos os perfis (alunos, professores, administradores).

Principais pontos:

- Leitura pública: prioriza `modules.image_url` com URLs públicas (Supabase Storage/public) e evita depender de `app_settings` quando não for acessível.
- Fallback robusto: tenta sequencialmente `image_url`, `image` (legado), thumbnails do YouTube e, por fim, um gradiente SVG.
- Tratamento de erros: registra falhas via `logger` e `monitoringService.reportError`, sem quebrar a UI.
- Performance: usa `loading="lazy"` e `decoding="async"` para navegação em conexões lentas.

Manutenção:

- Ao configurar imagens, garanta que o upload gere uma URL pública (bucket com `public` habilitado).
- Em caso de falhas recorrentes, verifique logs em `localStorage` (chave `mock_supabase_logs`) e na tabela `audit_logs` (se Supabase Auth estiver habilitado).
- Siga a ordem de candidatos no `ModuleCoverImage` para novos fallbacks.