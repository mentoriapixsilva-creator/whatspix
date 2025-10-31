# 🤖 Regras de Desenvolvimento para IA - Gil WhatsPix

Este documento estabelece as diretrizes e a pilha de tecnologia para o desenvolvimento e manutenção do aplicativo Gil WhatsPix.

## 🚀 Pilha de Tecnologia

O projeto Gil WhatsPix é construído com as seguintes tecnologias principais:

*   **Frontend**: React 18 com TypeScript para uma experiência de usuário robusta e tipada.
*   **Estilização**: Tailwind CSS para um desenvolvimento de UI rápido e responsivo, utilizando classes utilitárias.
*   **Roteamento**: React Router DOM para navegação declarativa e gerenciamento de rotas.
*   **Ícones**: Lucide React para uma vasta biblioteca de ícones vetoriais leves e personalizáveis.
*   **Build Tool**: Vite para um ambiente de desenvolvimento rápido e otimizado para produção.
*   **Backend como Serviço (BaaS)**: Supabase, que fornece:
    *   **Banco de Dados**: PostgreSQL para armazenamento de dados relacional.
    *   **Autenticação**: Supabase Auth para gerenciamento de usuários e sessões.
    *   **Storage**: Supabase Storage para armazenamento de arquivos (imagens, documentos).
    *   **Realtime**: Supabase Realtime para atualizações de dados em tempo real.
*   **Componentes UI**: shadcn/ui para componentes de interface de usuário acessíveis e personalizáveis.
*   **Gerenciamento de Erros**: Um serviço centralizado (`errorService`) para padronizar o tratamento e o log de erros.
*   **Cache de Dados**: Um serviço centralizado (`cacheService`) para otimizar a performance e reduzir requisições ao backend.
*   **Otimização de Dados**: Um serviço (`optimizedDataService`) para consultas eficientes e otimizadas ao Supabase.

## 📚 Regras de Uso de Bibliotecas e Estrutura

Para garantir consistência, manutenibilidade e performance, siga estas regras:

1.  **Componentes UI**:
    *   **Priorize shadcn/ui**: Sempre que possível, utilize os componentes pré-construídos do shadcn/ui.
    *   **Novos Componentes**: Se um componente shadcn/ui não atender aos requisitos ou precisar de personalização profunda, crie um novo componente em `src/components/` ou `src/components/admin/` utilizando Tailwind CSS. Nunca modifique os arquivos originais do shadcn/ui.

2.  **Estilização**:
    *   **Tailwind CSS**: Utilize exclusivamente Tailwind CSS para todos os estilos. Evite estilos inline ou arquivos CSS separados para componentes, exceto para estilos globais em `src/index.css`.
    *   **Responsividade**: Todos os designs devem ser responsivos, utilizando as classes utilitárias do Tailwind CSS.

3.  **Ícones**:
    *   **Lucide React**: Use `lucide-react` para todos os ícones na aplicação.

4.  **Roteamento**:
    *   **React Router DOM**: Utilize `react-router-dom` para toda a navegação.
    *   **Definição de Rotas**: Mantenha a definição das rotas centralizada em `src/App.tsx`.

5.  **Gerenciamento de Estado**:
    *   **Estado Local**: Para o estado dentro de um componente, use `useState` e `useReducer` do React.
    *   **Estado Global**: Para o estado compartilhado entre múltiplos componentes (ex: autenticação), utilize a Context API do React (ex: `AuthContext`).

6.  **Interação com Backend (Supabase)**:
    *   **Cliente Supabase**: Use o cliente Supabase (`@supabase/supabase-js`) através dos serviços encapsulados (`supabaseService.ts`, `storageService.ts`, `realtimeService.ts`).
    *   **Serviços de Dados Otimizados**: Para buscar e manipular dados do Supabase, utilize o `optimizedDataService` para aproveitar o cache e as consultas eficientes.

7.  **Tratamento de Erros**:
    *   **ErrorService**: Utilize o `errorService` (`src/services/errorService.ts`) para criar, logar e reportar todos os erros da aplicação.

8.  **Cache**:
    *   **CacheService**: Implemente o `cacheService` (`src/services/cacheService.ts`) para todas as necessidades de cache, visando melhorar a performance e reduzir a carga do servidor.

9.  **Estrutura de Arquivos**:
    *   `src/pages/`: Para as principais visualizações/páginas da aplicação.
    *   `src/components/`: Para componentes de UI reutilizáveis.
    *   `src/components/admin/`: Para componentes específicos do painel administrativo.
    *   `src/contexts/`: Para provedores de Contexto React.
    *   `src/services/`: Para lógica de negócios, interações com API e funções utilitárias.
    *   `src/lib/`: Para configurações de bibliotecas de terceiros (ex: `supabase.ts`).
    *   `src/types/`: Para definições de tipos TypeScript.
    *   **Novos Arquivos**: Sempre crie um novo arquivo para cada novo componente ou hook, independentemente do tamanho.

10. **Qualidade de Código**:
    *   **TypeScript**: Mantenha o código fortemente tipado com TypeScript.
    *   **Sem Implementações Parciais**: Todas as funcionalidades devem ser implementadas de forma completa e funcional, sem placeholders ou comentários `TODO` para o usuário.
    *   **Simplicidade e Elegância**: Priorize soluções simples e diretas, evitando super-engenharia.
    *   **Internacionalização**: Assuma o português (pt-BR) como idioma principal para textos da UI.