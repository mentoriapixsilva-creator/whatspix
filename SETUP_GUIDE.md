# Guia Rápido de Setup - Supabase Integration

Este guia ajuda a configurar rapidamente a integração do Gil WhatsPix com o Supabase.

## 🚀 Setup em 5 Passos

### 1️⃣ Configurar Projeto Supabase

```bash
# 1. Acesse https://supabase.com
# 2. Crie novo projeto
# 3. Anote as credenciais:
#    - Project URL: https://seu-projeto.supabase.co
#    - Anon Key: eyJhbGciOiJIUzI1NiIs...
#    - Service Role Key: eyJhbGciOiJIUzI1NiIs...
```

### 2️⃣ Configurar Ambiente Local

```bash
# Copie o arquivo .env.example para .env
cp .env.example .env

# Edite o arquivo .env com suas credenciais
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
SUPABASE_SERVICE_KEY=sua-chave-service
```

### 3️⃣ Executar Scripts SQL

```sql
-- Execute na ordem no SQL Editor do Supabase:

-- 1. Schema
-- Copie e cole todo o conteúdo de database/schema.sql

-- 2. Functions  
-- Copie e cole todo o conteúdo de database/functions.sql

-- 3. Seed Data (opcional)
-- Copie e cole todo o conteúdo de database/seed_data.sql
```

### 4️⃣ Configurar Storage

```bash
# No painel do Supabase > Storage, crie os buckets:
avatars (público)
course-thumbnails (público) 
lesson-materials (privado)
creative-files (público)
offer-attachments (público)
```

### 5️⃣ Iniciar Aplicação

```bash
# Instalar dependências
npm install

# Iniciar desenvolvimento
npm run dev

# Acesse http://localhost:5173
```

## 🔧 Verificação Rápida

### Teste de Conexão

Abra o console do navegador e execute:

```javascript
// Teste básico
import { supabase } from './src/lib/supabase';

supabase.from('profiles').select('count').single()
  .then(({ data, error }) => {
    console.log('Conexão:', error ? '❌ Falhou' : '✅ OK');
    console.log('Erro:', error);
  });
```

### Teste Completo

Acesse: `http://localhost:5173/admin/integracao`

Clique em "Executar Todos os Testes" para verificar:
- ✅ Conexão com Supabase
- ✅ Autenticação
- ✅ Serviços de dados
- ✅ Storage
- ✅ Segurança (RLS)

## 📱 Migração de Dados

Se você já usava o sistema com localStorage:

1. Faça login na aplicação
2. O modal de migração aparecerá automaticamente
3. Clique em "Iniciar Migração"
4. Aguarde a conclusão

## 🛠️ Comandos Úteis

```bash
# Verificar tipos
npm run typecheck

# Lint do código
npm run lint

# Build para produção
npm run build

# Preview do build
npm run preview
```

## 🔍 Debug

### Habilitar Logs Detalhados

```typescript
// Em src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    debug: true, // Habilita logs detalhados
    db: {
      schema: 'public'
    }
  }
);
```

### Verificar Estado

```javascript
// No console do navegador
console.log('Sessão:', await supabase.auth.getSession());
console.log('Usuário:', await supabase.auth.getUser());
console.log('Buckets:', await supabase.storage.listBuckets());
```

## ⚠️ Problemas Comuns

### CORS Error
```bash
# Solução: Configure CORS no painel do Supabase
# Settings > API > Additional Settings > CORS
# Adicione: http://localhost:5173
```

### Auth Error
```bash
# Verifique:
# 1. Variáveis de ambiente no .env
# 2. URLs de redirect em Authentication > Settings
# 3. Site URL configurado corretamente
```

### RLS Error
```bash
# Execute os scripts SQL na ordem:
# 1. schema.sql (cria tabelas e políticas)
# 2. functions.sql (cria funções e triggers)
```

### Storage Error
```bash
# Verifique se os buckets existem:
# Storage > Buckets
# Crie: avatars, course-thumbnails, lesson-materials, creative-files, offer-attachments
```

## 📚 Recursos Adicionais

### Documentação
- [Supabase Docs](https://supabase.com/docs)
- [React Integration](https://supabase.com/docs/guides/auth-social-login/auth-react)
- [Storage Guide](https://supabase.com/docs/guides/storage)

### Exemplos de Código
```typescript
// Autenticação
const { user, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
});

// Consulta com Realtime
const subscription = supabase
  .channel('public:posts')
  .on('postgres_changes', 
    { event: 'INSERT', schema: 'public', table: 'posts' },
    (payload) => console.log('Novo post:', payload)
  )
  .subscribe();

// Upload de arquivo
const { data, error } = await supabase.storage
  .from('avatars')
  .upload('user123.jpg', file);
```

## 🎯 Próximos Passos

1. **Produção**: Configure domínio personalizado
2. **Monitoramento**: Adicione analytics e monitoring
3. **Testes**: Implemente testes automatizados
4. **CI/CD**: Configure deploy automático
5. **Performance**: Otimize queries e adicione cache

## 📞 Suporte

- **Issues**: GitHub do projeto
- **Docs**: `SUPABASE_INTEGRATION.md`
- **Testes**: `/admin/integracao`
- **Console**: `window.runSupabaseTests()`

---

**Lembre-se**: Este guia é para desenvolvimento local. Para produção, ajuste as configurações de segurança e domínios.