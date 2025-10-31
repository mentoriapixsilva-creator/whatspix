-- Criação das tabelas para o sistema Gil WhatsPix
-- Execute este script no SQL Editor do Supabase

-- Habilitar RLS (Row Level Security)
-- ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Tabela de perfis de usuários
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  username TEXT UNIQUE NOT NULL COLLATE "utf8mb4_unicode_ci",
  display_name TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  avatar_url TEXT COLLATE "utf8mb4_unicode_ci",
  bio TEXT DEFAULT '' COLLATE "utf8mb4_unicode_ci",
  reputation_points INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir codificação UTF-8 para a tabela
ALTER TABLE profiles ALTER COLUMN username TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE profiles ALTER COLUMN display_name TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE profiles ALTER COLUMN avatar_url TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE profiles ALTER COLUMN bio TYPE TEXT COLLATE "utf8mb4_unicode_ci";

-- Tabela de cursos
CREATE TABLE IF NOT EXISTS courses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  description TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  instructor TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  duration TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  level TEXT NOT NULL CHECK (level IN ('Básico', 'Intermediário', 'Avançado')) COLLATE "utf8mb4_unicode_ci",
  thumbnail TEXT COLLATE "utf8mb4_unicode_ci",
  students INTEGER DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0.0,
  price TEXT NOT NULL COLLATE "utf8mb4_unicode_ci",
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir codificação UTF-8 para a tabela
ALTER TABLE courses ALTER COLUMN title TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN description TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN instructor TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN duration TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN level TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN thumbnail TYPE TEXT COLLATE "utf8mb4_unicode_ci";
ALTER TABLE courses ALTER COLUMN price TYPE TEXT COLLATE "utf8mb4_unicode_ci";

-- Tabela de módulos dos cursos
CREATE TABLE IF NOT EXISTS course_modules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image TEXT DEFAULT '📱',
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de aulas/lições
CREATE TABLE IF NOT EXISTS lessons (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID REFERENCES course_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  duration TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de materiais das aulas
CREATE TABLE IF NOT EXISTS lesson_materials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de progresso do estudante
CREATE TABLE IF NOT EXISTS student_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT false,
  watch_time INTEGER DEFAULT 0, -- em segundos
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

-- Tabela de bookmarks/favoritos
CREATE TABLE IF NOT EXISTS bookmarks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE,
  position INTEGER DEFAULT 0, -- posição em segundos no vídeo
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, lesson_id)
);

-- Tabela de posts do fórum
CREATE TABLE IF NOT EXISTS forum_posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de comentários dos posts
CREATE TABLE IF NOT EXISTS forum_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES forum_posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de likes dos posts
CREATE TABLE IF NOT EXISTS forum_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID REFERENCES forum_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- Tabela de ofertas
CREATE TABLE IF NOT EXISTS offers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  budget TEXT NOT NULL,
  deadline TEXT NOT NULL,
  type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de criativos
CREATE TABLE IF NOT EXISTS creatives (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price TEXT NOT NULL,
  downloads INTEGER DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0.0,
  thumbnail TEXT,
  category TEXT NOT NULL,
  file_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de badges/conquistas
CREATE TABLE IF NOT EXISTS badges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  points INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de badges dos usuários
CREATE TABLE IF NOT EXISTS user_badges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

-- Tabela de notificações
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS em todas as tabelas
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Políticas RLS básicas

-- Profiles: usuários podem ver todos os perfis, mas só editar o próprio
CREATE POLICY "Profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Courses: todos podem ver cursos publicados
CREATE POLICY "Published courses are viewable by everyone" ON courses FOR SELECT USING (published = true);

-- Course modules: todos podem ver módulos de cursos publicados
CREATE POLICY "Course modules are viewable by everyone" ON course_modules 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses 
      WHERE courses.id = course_modules.course_id 
      AND courses.published = true
    )
  );

-- Lessons: todos podem ver aulas publicadas
CREATE POLICY "Published lessons are viewable by everyone" ON lessons FOR SELECT USING (published = true);

-- Student progress: usuários só podem ver/editar seu próprio progresso
CREATE POLICY "Users can view own progress" ON student_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON student_progress FOR ALL USING (auth.uid() = user_id);

-- Bookmarks: usuários só podem ver/editar seus próprios bookmarks
CREATE POLICY "Users can manage own bookmarks" ON bookmarks FOR ALL USING (auth.uid() = user_id);

-- Forum posts: todos podem ver, usuários autenticados podem criar
CREATE POLICY "Forum posts are viewable by everyone" ON forum_posts FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create posts" ON forum_posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own posts" ON forum_posts FOR UPDATE USING (auth.uid() = author_id);

-- Forum comments: todos podem ver, usuários autenticados podem criar
CREATE POLICY "Forum comments are viewable by everyone" ON forum_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create comments" ON forum_comments FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Forum likes: usuários autenticados podem dar like
CREATE POLICY "Users can manage own likes" ON forum_likes FOR ALL USING (auth.uid() = user_id);

-- Offers: todos podem ver, usuários autenticados podem criar
CREATE POLICY "Offers are viewable by everyone" ON offers FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create offers" ON offers FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own offers" ON offers FOR UPDATE USING (auth.uid() = author_id);

-- Creatives: todos podem ver, usuários autenticados podem criar
CREATE POLICY "Creatives are viewable by everyone" ON creatives FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create creatives" ON creatives FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own creatives" ON creatives FOR UPDATE USING (auth.uid() = author_id);

-- Badges: todos podem ver
CREATE POLICY "Badges are viewable by everyone" ON badges FOR SELECT USING (true);

-- User badges: usuários podem ver seus próprios badges
CREATE POLICY "Users can view own badges" ON user_badges FOR SELECT USING (auth.uid() = user_id);

-- Notifications: usuários só podem ver suas próprias notificações
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Inserir dados iniciais

-- Inserir badges padrão
INSERT INTO badges (name, description, icon, color, points) VALUES
('Primeiro Login', 'Fez o primeiro login na plataforma', '🎉', 'blue', 10),
('Primeira Aula', 'Assistiu à primeira aula', '📚', 'green', 25),
('Estudante Dedicado', 'Completou 5 aulas', '🎓', 'purple', 100),
('Expert', 'Completou 20 aulas', '🏆', 'gold', 500),
('Participativo', 'Fez o primeiro post no fórum', '💬', 'orange', 50),
('Influenciador', 'Recebeu 50 likes nos posts', '⭐', 'red', 200);

-- Inserir cursos de exemplo
INSERT INTO courses (title, description, instructor, duration, level, thumbnail, students, rating, price, published) VALUES
('WhatsApp Business API - Do Básico ao Avançado', 'Aprenda tudo sobre a API do WhatsApp Business, desde a configuração inicial até integrações complexas.', 'Prof. Carlos Silva', '8 horas', 'Intermediário', 'https://images.pexels.com/photos/270348/pexels-photo-270348.jpeg?auto=compress&cs=tinysrgb&w=600', 234, 4.8, 'R$ 197,00', true),
('Automação de Vendas com WhatsApp', 'Descubra como automatizar seu processo de vendas usando WhatsApp e aumentar suas conversões.', 'Ana Marketing', '6 horas', 'Básico', 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg?auto=compress&cs=tinysrgb&w=600', 456, 4.9, 'R$ 147,00', true),
('Chatbots Inteligentes para WhatsApp', 'Construa chatbots inteligentes com IA para atendimento automatizado no WhatsApp.', 'Dr. Pedro Tech', '10 horas', 'Avançado', 'https://images.pexels.com/photos/8386434/pexels-photo-8386434.jpeg?auto=compress&cs=tinysrgb&w=600', 189, 4.7, 'R$ 297,00', true),
('Marketing Digital via WhatsApp', 'Estratégias comprovadas de marketing digital usando WhatsApp Business.', 'Maria Digital', '5 horas', 'Básico', 'https://images.pexels.com/photos/3184357/pexels-photo-3184357.jpeg?auto=compress&cs=tinysrgb&w=600', 678, 4.6, 'R$ 97,00', true);