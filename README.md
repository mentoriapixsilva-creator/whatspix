# 🟢 Gil WhatsPix

Uma comunidade moderna e interativa inspirada no layout do WhatsApp, desenvolvida para alunos e profissionais que desejam vender através do WhatsApp Business.

![React](https://img.shields.io/badge/React-18.3.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5.3-blue)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.1-38bdf8)
![Vite](https://img.shields.io/badge/Vite-5.4.2-646cff)

## 📋 Sobre o Projeto

WhatsPix é uma plataforma completa que oferece:

- **Fórum Interativo**: Compartilhe conhecimento e tire dúvidas com a comunidade
- **Aulas & Treinamentos**: Cursos especializados em WhatsApp Marketing
- **Ofertas & Oportunidades**: Vagas e projetos para profissionais
- **Bot Integrado**: Automação de WhatsApp Business
- **Criativos & Templates**: Materiais prontos para campanhas
- **Sistema de Ranking**: Gamificação com pontos e badges
- **Perfil Personalizado**: Acompanhe sua evolução na plataforma

## 🚀 Tecnologias

- **Frontend**: React 18 + TypeScript
- **Estilização**: TailwindCSS
- **Roteamento**: React Router DOM
- **Ícones**: Lucide React
- **Build Tool**: Vite
- **Backend (Preparado)**: Supabase
- **Linting**: ESLint

## 📦 Instalação

### Pré-requisitos

- Node.js 18+ 
- npm ou yarn

### Passos

1. **Clone o repositório**
```bash
git clone https://github.com/seu-usuario/whatspix.git
cd whatspix
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure as variáveis de ambiente**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais do Supabase:
```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima
```

4. **Inicie o servidor de desenvolvimento**
```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`

## 🎯 Scripts Disponíveis

```bash
npm run dev        # Inicia o servidor de desenvolvimento
npm run build      # Cria build de produção
npm run preview    # Preview do build de produção
npm run lint       # Executa o linter
npm run typecheck  # Verifica tipos TypeScript
```

## 🏗️ Estrutura do Projeto

```
whatspix/
├── src/
│   ├── components/          # Componentes React
│   │   ├── Auth.tsx        # Autenticação
│   │   ├── Layout.tsx      # Layout principal
│   │   ├── HomePage.tsx    # Página inicial
│   │   ├── ForumPage.tsx   # Fórum
│   │   ├── ClassesPage.tsx # Aulas
│   │   ├── OffersPage.tsx  # Ofertas
│   │   ├── BotPage.tsx     # Bot
│   │   ├── CreativesPage.tsx # Criativos
│   │   ├── RankingPage.tsx # Ranking
│   │   ├── ProfilePage.tsx # Perfil
│   │   └── NotificationsPage.tsx # Notificações
│   ├── contexts/           # Contextos React
│   │   └── AuthContext.tsx # Contexto de autenticação
│   ├── data/              # Dados mock
│   │   └── mockData.ts    # Dados de exemplo
│   ├── lib/               # Bibliotecas
│   │   └── supabase.ts    # Cliente Supabase
│   ├── types/             # Tipos TypeScript
│   │   └── database.ts    # Tipos do banco
│   ├── App.tsx            # Componente principal
│   ├── main.tsx           # Entry point
│   └── index.css          # Estilos globais
├── public/                # Arquivos públicos
├── .env.example          # Exemplo de variáveis de ambiente
├── package.json          # Dependências
├── tsconfig.json         # Configuração TypeScript
├── vite.config.ts        # Configuração Vite
└── tailwind.config.js    # Configuração Tailwind

```

## 🎨 Funcionalidades Principais

### 1. Sistema de Autenticação
- Login e cadastro de usuários
- Perfis personalizados
- Gerenciamento de sessão

### 2. Fórum Interativo
- Criar posts com categorias
- Filtrar por categoria
- Sistema de likes e comentários
- Busca em tempo real

### 3. Aulas & Cursos
- Catálogo de cursos
- Filtros por nível
- Avaliações e reviews
- Progresso do aluno

### 4. Sistema de Gamificação
- Pontos de reputação
- Sistema de níveis
- Badges e conquistas
- Ranking da comunidade

### 5. Notificações
- Notificações em tempo real
- Contador de não lidas
- Diferentes tipos (likes, comentários, badges)

## 🔐 Autenticação (Modo Demo)

Para testar a aplicação, use as credenciais:

```
Email: whatspix@gmail.com
Senha: Whatspix123
```

## 🎨 Paleta de Cores

A aplicação usa as cores oficiais do WhatsApp:

- **Verde Principal**: `#25d366`
- **Verde Escuro**: `#075e54`
- **Verde Médio**: `#128c7e`
- **Fundo**: `#e5ddd5` / `#f0f0f0`

## 📱 Responsividade

O projeto é totalmente responsivo e otimizado para:
- 📱 Mobile (320px+)
- 📱 Tablet (768px+)
- 💻 Desktop (1024px+)
- 🖥️ Large Desktop (1280px+)

## 🔄 Integração com Supabase

O projeto está preparado para integração com Supabase. Para ativar:

1. Crie um projeto no [Supabase](https://supabase.com)
2. Configure as tabelas conforme `src/types/database.ts`
3. Adicione as credenciais no `.env`
4. Descomente o código de integração em `AuthContext.tsx`

### Estrutura do Banco de Dados

```sql
-- Tabela de perfis
profiles (
  id uuid primary key,
  username text unique,
  display_name text,
  avatar_url text,
  bio text,
  reputation_points integer,
  level integer,
  created_at timestamp,
  updated_at timestamp
)

-- Tabela de posts do fórum
forum_posts (
  id uuid primary key,
  category_id uuid,
  author_id uuid,
  title text,
  content text,
  views integer,
  likes integer,
  created_at timestamp,
  updated_at timestamp
)

-- Outras tabelas: badges, notifications, classes, offers, creatives
```

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Roadmap

- [ ] Integração completa com Supabase
- [ ] Sistema de comentários nos posts
- [ ] Chat em tempo real
- [ ] Upload de arquivos e imagens
- [ ] Sistema de pagamentos para cursos
- [ ] API para integração com WhatsApp Business
- [ ] Aplicativo mobile (React Native)
- [ ] Dashboard de analytics
- [ ] Sistema de afiliados

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Autor

**Gil WhatsPix Team**

- Website: [gilwhatspix.com](https://gilwhatspix.com)
- Email: contato@gilwhatspix.com

## 🙏 Agradecimentos

- [React](https://reactjs.org/)
- [TailwindCSS](https://tailwindcss.com/)
- [Lucide Icons](https://lucide.dev/)
- [Supabase](https://supabase.com/)
- [Vite](https://vitejs.dev/)

---

⭐ Se este projeto te ajudou, considere dar uma estrela no GitHub!
