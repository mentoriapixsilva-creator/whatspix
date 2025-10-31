-- Correções de Segurança Críticas para o Sistema Gil WhatsPix
-- Execute este script no SQL Editor do Supabase com privilégios de administrador

-- =====================================================
-- 1. POLÍTICAS RLS ADICIONAIS E CORREÇÕES
-- =====================================================

-- Remover políticas existentes para recriar de forma segura
-- Verificar se políticas existem antes de remover
DO $$
BEGIN
    -- Remover apenas se existirem
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Users can update own profile') THEN
        DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Users can insert own profile') THEN
        DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'forum_posts' AND policyname = 'Authenticated users can create posts') THEN
        DROP POLICY IF EXISTS "Authenticated users can create posts" ON forum_posts;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'forum_posts' AND policyname = 'Users can update own posts') THEN
        DROP POLICY IF EXISTS "Users can update own posts" ON forum_posts;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'forum_comments' AND policyname = 'Authenticated users can create comments') THEN
        DROP POLICY IF EXISTS "Authenticated users can create comments" ON forum_comments;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'forum_comments' AND policyname = 'Users can update own comments') THEN
        DROP POLICY IF EXISTS "Users can update own comments" ON forum_comments;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'creatives' AND policyname = 'Authenticated users can create creatives') THEN
        DROP POLICY IF EXISTS "Authenticated users can create creatives" ON creatives;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'creatives' AND policyname = 'Users can update own creatives') THEN
        DROP POLICY IF EXISTS "Users can update own creatives" ON creatives;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'offers' AND policyname = 'Authenticated users can create offers') THEN
        DROP POLICY IF EXISTS "Authenticated users can create offers" ON offers;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'offers' AND policyname = 'Users can update own offers') THEN
        DROP POLICY IF EXISTS "Users can update own offers" ON offers;
    END IF;
END $$;

-- Políticas de Profiles (CORRIGIDAS)
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins can manage all profiles" ON profiles FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Courses (CORRIGIDAS)
CREATE POLICY "Published courses are viewable by everyone" ON courses FOR SELECT USING (published = true);
CREATE POLICY "Admins can manage all courses" ON courses FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Course Modules (CORRIGIDAS)
CREATE POLICY "Course modules are viewable by everyone" ON course_modules 
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM courses 
      WHERE courses.id = course_modules.course_id 
      AND (courses.published = true OR 
            EXISTS (
              SELECT 1 FROM profiles 
              WHERE profiles.id = auth.uid() 
              AND profiles.level >= 10
            ))
    )
  );
CREATE POLICY "Admins can manage all course modules" ON course_modules FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Lessons (CORRIGIDAS)
CREATE POLICY "Published lessons are viewable by everyone" ON lessons FOR SELECT USING (published = true);
CREATE POLICY "Admins can manage all lessons" ON lessons FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Student Progress (CORRIGIDAS)
CREATE POLICY "Users can view own progress" ON student_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON student_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all progress" ON student_progress FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Bookmarks (CORRIGIDAS)
CREATE POLICY "Users can manage own bookmarks" ON bookmarks FOR ALL USING (auth.uid() = user_id);

-- Políticas de Forum Posts (CORRIGIDAS)
CREATE POLICY "Forum posts are viewable by everyone" ON forum_posts FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create posts" ON forum_posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own posts" ON forum_posts FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Users can delete own posts" ON forum_posts FOR DELETE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage all posts" ON forum_posts FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Forum Comments (CORRIGIDAS)
CREATE POLICY "Forum comments are viewable by everyone" ON forum_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create comments" ON forum_comments FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own comments" ON forum_comments FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Users can delete own comments" ON forum_comments FOR DELETE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage all comments" ON forum_comments FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Forum Likes (CORRIGIDAS)
CREATE POLICY "Users can manage own likes" ON forum_likes FOR ALL USING (auth.uid() = user_id);

-- Políticas de Offers (CORRIGIDAS)
CREATE POLICY "Offers are viewable by everyone" ON offers FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create offers" ON offers FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own offers" ON offers FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Users can delete own offers" ON offers FOR DELETE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage all offers" ON offers FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Creatives (CORRIGIDAS)
CREATE POLICY "Creatives are viewable by everyone" ON creatives FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create creatives" ON creatives FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Users can update own creatives" ON creatives FOR UPDATE USING (auth.uid() = author_id);
CREATE POLICY "Users can delete own creatives" ON creatives FOR DELETE USING (auth.uid() = author_id);
CREATE POLICY "Admins can manage all creatives" ON creatives FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Badges (CORRIGIDAS)
CREATE POLICY "Badges are viewable by everyone" ON badges FOR SELECT USING (true);
CREATE POLICY "Admins can manage all badges" ON badges FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de User Badges (CORRIGIDAS)
CREATE POLICY "Users can view own badges" ON user_badges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can assign badges" ON user_badges FOR INSERT WITH CHECK (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.level >= 10
  )
);

-- Políticas de Notifications (CORRIGIDAS)
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "System can create notifications" ON notifications FOR INSERT WITH CHECK (true);

-- =====================================================
-- 2. ÍNDICES DE PERFORMANCE
-- =====================================================

-- Índices para tabelas principais
CREATE INDEX IF NOT EXISTS idx_profiles_level ON profiles(level);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON profiles(created_at);

CREATE INDEX IF NOT EXISTS idx_courses_published ON courses(published);
CREATE INDEX IF NOT EXISTS idx_courses_instructor ON courses(instructor);
CREATE INDEX IF NOT EXISTS idx_courses_created_at ON courses(created_at);

CREATE INDEX IF NOT EXISTS idx_course_modules_course_id ON course_modules(course_id);
CREATE INDEX IF NOT EXISTS idx_course_modules_order_index ON course_modules(order_index);

CREATE INDEX IF NOT EXISTS idx_lessons_module_id ON lessons(module_id);
CREATE INDEX IF NOT EXISTS idx_lessons_published ON lessons(published);
CREATE INDEX IF NOT EXISTS idx_lessons_order_index ON lessons(order_index);

CREATE INDEX IF NOT EXISTS idx_student_progress_user_id ON student_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_course_id ON student_progress(course_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_lesson_id ON student_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_completed ON student_progress(completed);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_course_id ON bookmarks(course_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_lesson_id ON bookmarks(lesson_id);

CREATE INDEX IF NOT EXISTS idx_forum_posts_author_id ON forum_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_forum_posts_category ON forum_posts(category);
CREATE INDEX IF NOT EXISTS idx_forum_posts_created_at ON forum_posts(created_at);
CREATE INDEX IF NOT EXISTS idx_forum_posts_views ON forum_posts(views);
CREATE INDEX IF NOT EXISTS idx_forum_posts_likes ON forum_posts(likes);

CREATE INDEX IF NOT EXISTS idx_forum_comments_post_id ON forum_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_forum_comments_author_id ON forum_comments(author_id);
CREATE INDEX IF NOT EXISTS idx_forum_comments_created_at ON forum_comments(created_at);

CREATE INDEX IF NOT EXISTS idx_forum_likes_post_id ON forum_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_forum_likes_user_id ON forum_likes(user_id);

CREATE INDEX IF NOT EXISTS idx_offers_author_id ON offers(author_id);
CREATE INDEX IF NOT EXISTS idx_offers_type ON offers(type);
CREATE INDEX IF NOT EXISTS idx_offers_created_at ON offers(created_at);

CREATE INDEX IF NOT EXISTS idx_creatives_author_id ON creatives(author_id);
CREATE INDEX IF NOT EXISTS idx_creatives_category ON creatives(category);
CREATE INDEX IF NOT EXISTS idx_creatives_downloads ON creatives(downloads);
CREATE INDEX IF NOT EXISTS idx_creatives_rating ON creatives(rating);
CREATE INDEX IF NOT EXISTS idx_creatives_created_at ON creatives(created_at);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_id ON user_badges(badge_id);
CREATE INDEX IF NOT EXISTS idx_user_badges_earned_at ON user_badges(earned_at);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- =====================================================
-- 3. TRIGGERS DE AUDITORIA
-- =====================================================

-- Função para auditoria de mudanças
CREATE OR REPLACE FUNCTION audit_changes()
RETURNS TRIGGER AS $$
BEGIN
  -- Registrar mudanças em tabela de auditoria (se existir)
  IF TG_OP = 'DELETE' THEN
    -- Log de exclusão
    PERFORM 1; -- Placeholder para implementação
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log de atualização
    PERFORM 1; -- Placeholder para implementação
  ELSIF TG_OP = 'INSERT' THEN
    -- Log de inserção
    PERFORM 1; -- Placeholder para implementação
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar triggers de auditoria para tabelas críticas
-- (Descomente quando tiver tabela de auditoria implementada)
-- CREATE TRIGGER audit_profiles_changes AFTER INSERT OR UPDATE OR DELETE ON profiles FOR EACH ROW EXECUTE FUNCTION audit_changes();
-- CREATE TRIGGER audit_forum_posts_changes AFTER INSERT OR UPDATE OR DELETE ON forum_posts FOR EACH ROW EXECUTE FUNCTION audit_changes();
-- CREATE TRIGGER audit_courses_changes AFTER INSERT OR UPDATE OR DELETE ON courses FOR EACH ROW EXECUTE FUNCTION audit_changes();

-- =====================================================
-- 4. FUNÇÕES DE SEGURANÇA ADICIONAIS
-- =====================================================

-- Função para verificar se usuário é admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = user_id 
    AND profiles.level >= 10
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para verificar permissão em recurso específico
CREATE OR REPLACE FUNCTION check_resource_permission(
  resource_table TEXT,
  resource_id UUID,
  user_id UUID,
  required_permission TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Admins têm todas as permissões
  IF is_admin(user_id) THEN
    RETURN TRUE;
  END IF;
  
  -- Verificar permissão específica baseada na tabela
  CASE resource_table
    WHEN 'forum_posts' THEN
      RETURN EXISTS (
        SELECT 1 FROM forum_posts 
        WHERE forum_posts.id = resource_id 
        AND forum_posts.author_id = user_id
      );
    WHEN 'courses' THEN
      RETURN EXISTS (
        SELECT 1 FROM courses 
        WHERE courses.id = resource_id 
        AND courses.published = TRUE
      );
    -- Adicionar outros casos conforme necessário
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 5. VALIDAÇÕES DE DADOS
-- =====================================================

-- Adicionar validações para campos críticos
ALTER TABLE profiles ADD CONSTRAINT check_level_positive CHECK (level >= 1);
ALTER TABLE profiles ADD CONSTRAINT check_reputation_non_negative CHECK (reputation_points >= 0);
ALTER TABLE profiles ADD CONSTRAINT check_username_length CHECK (LENGTH(username) >= 3);

ALTER TABLE courses ADD CONSTRAINT check_rating_range CHECK (rating >= 0 AND rating <= 5);
ALTER TABLE courses ADD CONSTRAINT check_students_non_negative CHECK (students >= 0);

ALTER TABLE forum_posts ADD CONSTRAINT check_title_not_empty CHECK (LENGTH(TRIM(title)) > 0);
ALTER TABLE forum_posts ADD CONSTRAINT check_content_not_empty CHECK (LENGTH(TRIM(content)) > 0);

ALTER TABLE lessons ADD CONSTRAINT check_duration_not_empty CHECK (LENGTH(TRIM(duration)) > 0);

-- =====================================================
-- 6. VIEWS OTIMIZADAS
-- =====================================================

-- View para posts populares (otimizada)
CREATE OR REPLACE VIEW popular_forum_posts AS
SELECT 
  fp.*,
  p.display_name as author_name,
  p.avatar_url as author_avatar,
  COUNT(fc.id) as comments_count
FROM forum_posts fp
JOIN profiles p ON fp.author_id = p.id
LEFT JOIN forum_comments fc ON fp.id = fc.post_id
GROUP BY fp.id, p.display_name, p.avatar_url
ORDER BY (fp.likes + fp.views + COUNT(fc.id)) DESC;

-- View para estatísticas de cursos (otimizada)
CREATE OR REPLACE VIEW course_statistics AS
SELECT 
  c.id,
  c.title,
  c.instructor,
  c.students,
  c.rating,
  COUNT(DISTINCT cm.id) as modules_count,
  COUNT(DISTINCT l.id) as lessons_count,
  COUNT(DISTINCT sp.user_id) as enrolled_students,
  AVG(CASE WHEN sp.completed THEN 1 ELSE 0 END) * 100 as completion_rate
FROM courses c
LEFT JOIN course_modules cm ON c.id = cm.course_id
LEFT JOIN lessons l ON cm.id = l.module_id
LEFT JOIN student_progress sp ON l.id = sp.lesson_id
WHERE c.published = true
GROUP BY c.id, c.title, c.instructor, c.students, c.rating;

-- =====================================================
-- 7. LIMPEZA DE DADOS ÓRFÃOS
-- =====================================================

-- Função para limpar dados órfãos
CREATE OR REPLACE FUNCTION cleanup_orphaned_data()
RETURNS TABLE(table_name TEXT, records_deleted INTEGER) AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Limpar progresso de aulas órfão
  DELETE FROM student_progress 
  WHERE lesson_id NOT IN (SELECT id FROM lessons)
  OR course_id NOT IN (SELECT id FROM courses)
  OR user_id NOT IN (SELECT id FROM auth.users);
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN NEXT('student_progress', deleted_count);
  
  -- Limpar bookmarks órfãos
  DELETE FROM bookmarks 
  WHERE lesson_id NOT IN (SELECT id FROM lessons)
  OR course_id NOT IN (SELECT id FROM courses)
  OR user_id NOT IN (SELECT id FROM auth.users);
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN NEXT('bookmarks', deleted_count);
  
  -- Limpar comentários órfãos
  DELETE FROM forum_comments 
  WHERE post_id NOT IN (SELECT id FROM forum_posts)
  OR author_id NOT IN (SELECT id FROM auth.users);
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN NEXT('forum_comments', deleted_count);
  
  -- Limpar likes órfãos
  DELETE FROM forum_likes 
  WHERE post_id NOT IN (SELECT id FROM forum_posts)
  OR user_id NOT IN (SELECT id FROM auth.users);
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN NEXT('forum_likes', deleted_count);
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 8. MELHORIAS DE PERFORMANCE
-- =====================================================

-- Configurações de otimização para o banco
ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
ALTER SYSTEM SET pg_stat_statements.track = 'all';
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET work_mem = '4MB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';

-- Analisar e atualizar estatísticas (executar periodicamente)
ANALYZE;

-- =====================================================
-- 9. RELATÓRIO DE SEGURANÇA
-- =====================================================

-- View para relatório de segurança
CREATE OR REPLACE VIEW security_report AS
SELECT 
  'users' as entity_type,
  COUNT(*) as total_count,
  COUNT(CASE WHEN level >= 10 THEN 1 END) as admin_count,
  COUNT(CASE WHEN level < 10 THEN 1 END) as regular_count,
  MAX(created_at) as latest_registration
FROM profiles
UNION ALL
SELECT 
  'posts' as entity_type,
  COUNT(*) as total_count,
  COUNT(CASE WHEN views > 100 THEN 1 END) as popular_count,
  COUNT(CASE WHEN likes > 10 THEN 1 END) as liked_count,
  MAX(created_at) as latest_post
FROM forum_posts
UNION ALL
SELECT 
  'courses' as entity_type,
  COUNT(*) as total_count,
  COUNT(CASE WHEN published = true THEN 1 END) as published_count,
  COUNT(CASE WHEN published = false THEN 1 END) as draft_count,
  MAX(created_at) as latest_course
FROM courses;

-- =====================================================
-- INSTRUÇÕES FINAIS
-- =====================================================

-- Recomendações de manutenção:
/*
1. Execute VACUUM ANALYZE semanalmente para manter performance
2. Monitore logs de acesso para detectar atividades suspeitas
3. Faça backup diário do banco de dados
4. Revise políticas RLS trimestralmente
5. Atualize estatísticas após grandes alterações de dados
6. Monitore o crescimento das tabelas para planejar particionamento
7. Implemente rate limiting na API para prevenir abusos
8. Use conexões SSL para todas as operações de banco
9. Limpe dados órfãos mensalmente usando cleanup_orphaned_data()
10. Revise permissões de usuários admin mensalmente
*/

-- Status final
SELECT 'Security fixes applied successfully!' as status,
       NOW() as applied_at;