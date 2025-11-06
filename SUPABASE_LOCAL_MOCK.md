# Mock de Supabase Local

Este documento descreve o ambiente local para desenvolvimento e testes antes da migração ao Supabase.

## Tabelas (estrutura simplificada)
- `courses`: `{ id, title, description, published, createdAt }`
- `modules`: `{ id, courseId, title, name, order, createdAt }`
- `lessons`: `{ id, moduleId, title, order, content, duration, createdAt }`

## Endpoints HTTP
Base URL: `http://localhost:4000/api`

- `GET /courses` → `Course[]`
- `POST /courses` → cria `{ title, description, published }`
- `PUT /courses/:id` → atualiza campos parciais
- `DELETE /courses/:id` → remove, com deleção em cascata de módulos/aulas

- `GET /modules?courseId=<id>` → `Module[]`
- `POST /modules` → cria `{ courseId, title, name, order }`
- `PUT /modules/:id` → atualiza
- `DELETE /modules/:id` → remove, com deleção de aulas relacionadas

- `GET /lessons?moduleId=<id>` → `Lesson[]`
- `POST /lessons` → cria `{ moduleId, title, order, content, duration }`
- `PUT /lessons/:id` → atualiza
- `DELETE /lessons/:id` → remove

## Cliente Frontend
Arquivo: `src/services/mockSupabaseClient.ts`

- Mantém a mesma interface de comunicação (funções `get/create/update/delete`) para cursos, módulos e aulas.
- Primeiro tenta chamar o backend (`fetch`), e faz fallback para armazenamento local (`localSupabase`).
- Registra logs em `localStorage` (`mock_supabase_logs`) e emite eventos `syncLog` para monitoramento.

## Armazenamento Local
Arquivo: `src/services/localSupabase.ts`

- Persiste no `localStorage` sob a chave `mock_supabase_db`.
- Garante integridade referencial e deleção em cascata.

## Testes
Arquivo: `src/__tests__/AdminFlow.test.tsx`

- Criação de aula: Verifica exibição em `ClassesPage` e preservação de metadados.
- Criação de módulo: Verifica listagem em `LearningPage` e relação aula-módulo.

## Execução

- Iniciar UI: `npm run dev`
- Iniciar API mock: `npm run mock:server`
- Rodar testes: `npm test`

## Migração futura

- O frontend usa `mockSupabaseClient` como camada de acesso. Substitua internamente por chamadas ao Supabase mantendo a mesma interface.
- Os endpoints simulam o padrão CRUD esperado e podem ser espelhados para rotas Supabase REST.