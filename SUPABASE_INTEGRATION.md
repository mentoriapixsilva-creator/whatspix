# Integração com Supabase - Gil WhatsPix

Este documento descreve como configurar e usar a integração completa do sistema Gil WhatsPix com o Supabase.

## 📋 Índice

1. [Pré-requisitos](#pré-requisitos)
2. [Configuração do Supabase](#configuração-do-supabase)
3. [Execução dos Scripts SQL](#execução-dos-scripts-sql)
4. [Configuração do Ambiente](#configuração-do-ambiente)
5. [Migração de Dados](#migração-de-dados)
6. [Recursos Disponíveis](#recursos-disponíveis)
7. [Uso dos Serviços](#uso-dos-serviços)
8. [Troubleshooting](#troubleshooting)

## 🚀 Pré-requisitos

- Node.js 18+ instalado
- Conta no Supabase (https://supabase.com)
- Projeto React/TypeScript configurado

## ⚙️ Configuração do Supabase

### 1. Criar Projeto

1. Acesse https://supabase.com
2. Crie um novo projeto
3. Anote as credenciais:
   - Project URL
   - Anon Key
   - Service Role Key

### 2. Configurar Autenticação

1. No painel do Supabase, vá para **Authentication > Settings**
2. Configure os provedores desejados (Email, Google, etc.)
3. Em **Site URL**, adicione: `http://localhost:5173`
4. Em **Redirect URLs**, adicione: `http://localhost:5173/**`

### 3. Configurar Storage

1. Vá para **Storage**
2. Crie os seguintes buckets:
   - `avatars` (público)
   - `course-thumbnails` (público)
   - `lesson-materials` (privado)
   - `creative-files` (público)
   - `offer-attachments` (público)

### 4. Configurar CORS

1. Vá para **Settings > API**
2. Em **Additional Settings**, configure CORS:
   - Origin: `http://localhost:5173`
   - Methods: `GET`, `POST`, `PUT`, `DELETE`, `OPTIONS`
   - Headers: `*`

## 🗄️ Execução dos Scripts SQL

Execute os scripts na ordem:

### 1. Schema.sql
```sql
-- Execute no SQL Editor do Supabase
-- Contém todas as tabelas, políticas RLS e dados iniciais
```

### 2. Functions.sql
```sql
-- Execute após o schema.sql
-- Contém funções RPC e triggers
```

### 3. Seed_data.sql (opcional)
```sql
-- Execute para popular com dados de exemplo
-- Contém cursos, módulos, aulas e posts de exemplo
```

## 🔧 Configuração do Ambiente

### 1. Variáveis de Ambiente

Crie/Atualize o arquivo `.env`:

```env
# Configurações do Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
SUPABASE_SERVICE_KEY=sua-chave-service

# Application Configuration
VITE_APP_NAME=Gil WhatsPix
VITE_APP_URL=http://localhost:5173

# WhatsApp Bot Configuration (opcional)
VITE_WHATSAPP_BOT_URL=https://wa.me/message/YOURBOT
```

### 2. Instalar Dependências

```bash
npm install @supabase/supabase-js
```

## 📊 Migração de Dados

O sistema inclui um serviço de migração automática para transferir dados do localStorage para o Supabase.

### Como Funciona

1. Ao fazer login, o sistema verifica se há dados locais
2. Se houver dados, exibe um modal de migração
3. O usuário pode iniciar a migração com um clique
4. Dados migrados:
   - Perfil do usuário
   - Cursos e módulos
   - Progresso de aprendizado
   - Bookmarks e favoritos

### Migração Manual

```typescript
import { migrationService } from './services/migrationService';

// Verificar se há dados para migrar
if (migrationService.hasDataToMigrate()) {
  // Iniciar migração
  const result = await migrationService.migrateAll();
  if (result.success) {
    console.log('Migração concluída!');
  }
}
```

## 🎯 Recursos Disponíveis

### Autenticação
- Login/Registro com email
- Gerenciamento de sessão
- Recuperação de senha
- Perfis de usuário

### Cursos e Aprendizado
- CRUD de cursos, módulos e aulas
- Progresso do estudante
- Bookmarks e favoritos
- Estatísticas de conclusão

### Fórum
- Posts e comentários
- Sistema de likes
- Categorias
- Busca e filtragem

### Ofertas e Criativos
- Marketplace de ofertas
- Galeria de criativos
- Downloads e avaliações
- Upload de arquivos

### Badges e Notificações
- Sistema de conquistas
- Notificações em tempo real
- Níveis e reputação

### Storage
- Upload de avatares
- Materiais de aula
- Arquivos de criativos
- Anexos de ofertas

## 🔌 Uso dos Serviços

### Autenticação

```typescript
import { useAuth } from './contexts/AuthContext';

const { user, signIn, signUp, signOut } = useAuth();

// Login
await signIn('email@example.com', 'password');

// Registro
await signUp('email@example.com', 'password', 'username', 'Display Name');

// Logout
await signOut();
```

### Serviços de Dados

```typescript
import { coursesService, profilesService } from './services/supabaseService';

// Buscar cursos
const courses = await coursesService.getPublishedCourses();

// Atualizar perfil
const profile = await profilesService.updateProfile(userId, {
  display_name: 'Novo Nome'
});
```

### Realtime

```typescript
import { useRealtime } from './services/realtimeService';

const { subscribeToForumPosts } = useRealtime();

// Inscrever-se a novos posts do fórum
const channelId = subscribeToForumPosts((payload) => {
  console.log('Novo post:', payload);
});
```

### Storage

```typescript
import { uploadAvatar, storageService } from './services/storageService';

// Upload de avatar
const result = await uploadAvatar(userId, file);
console.log('URL pública:', result.publicUrl);

// Download de arquivo
const blob = await storageService.downloadFile('avatars', 'path/to/file.jpg');
```

## 🐛 Troubleshooting

### Problemas Comuns

#### 1. Erro de CORS
- Verifique as configurações de CORS no painel do Supabase
- Certifique-se de que `http://localhost:5173` está autorizado

#### 2. Autenticação não funciona
- Verifique as variáveis de ambiente
- Confirme as URLs de redirect no painel
- Verifique se as políticas RLS estão configuradas

#### 3. Erros de permissão
- Execute os scripts SQL na ordem correta
- Verifique se as políticas RLS foram criadas
- Confirme se os buckets do Storage existem

#### 4. Migração falha
- Verifique a conexão com o Supabase
- Confirme se o usuário está autenticado
- Verifique o console para erros específicos

### Debug Mode

Para habilitar logs detalhados:

```typescript
// No início do seu app
import { supabase } from './lib/supabase';

supabase.realtime.setAuth('your-token');

// Habilitar logs
supabase.realtime.onConnect(() => {
  console.log('Conectado ao Supabase Realtime');
});
```

### Verificação de Saúde

```typescript
// Verificar conexão
const { data, error } = await supabase
  .from('profiles')
  .select('count')
  .single();

if (error) {
  console.error('Erro de conexão:', error);
} else {
  console.log('Conexão OK:', data);
}
```

## 📝 Notas Importantes

1. **Segurança**: Nunca exponha a `SUPABASE_SERVICE_KEY` no frontend
2. **Performance**: Use lazy loading para componentes pesados
3. **Cache**: O sistema mantém cache local para melhor performance
4. **Backup**: O Supabase faz backup automático dos dados
5. **Escalabilidade**: A arquitetura suporta milhares de usuários

## 🚀 Próximos Passos

1. Configure o ambiente de produção
2. Configure domínios personalizados
3. Implemente analytics
4. Adicione testes automatizados
5. Configure CI/CD

## 📞 Suporte

- Documentação do Supabase: https://supabase.com/docs
- Issues do projeto: GitHub Issues
- Comunidade: Discord do Supabase

---

**Atenção**: Este guia assume que você já tem um projeto React/TypeScript funcionando. Para novos projetos, siga a documentação oficial do Supabase para configuração inicial.