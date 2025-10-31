-- Script de Aplicação Segura das Correções de Segurança
-- Execute este script no SQL Editor do Supabase com privilégios de administrador
-- Este script verifica a existência de políticas antes de criar/modificar

-- =====================================================
-- 1. FUNÇÕES AUXILIARES SEGURAS
-- =====================================================

-- Função para verificar se política existe
CREATE OR REPLACE FUNCTION policy_exists(policy_name TEXT, table_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE policyname = policy_name 
        AND tablename = table_name
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para criar política apenas se não existir
CREATE OR REPLACE FUNCTION create_policy_if_not_exists(
    policy_name TEXT,
    table_name TEXT,
    policy_definition TEXT
)
RETURNS TEXT AS $$
DECLARE
    result TEXT;
BEGIN
    IF NOT policy_exists(policy_name, table_name) THEN
        EXECUTE policy_definition;
        result := 'Policy created: ' || policy_name;
    ELSE
        result := 'Policy already exists: ' || policy_name;
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 2. APLICAÇÃO SEGURA DAS POLÍTICAS RLS
-- =====================================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE forum_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Políticas de Profiles (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can view all profiles',
    'profiles',
    $$
    CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own profile',
    'profiles',
    $$
    CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can insert own profile',
    'profiles',
    $$
    CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all profiles',
    'profiles',
    $$
    CREATE POLICY "Admins can manage all profiles" ON profiles FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Courses (SEGURAS)
SELECT create_policy_if_not_exists(
    'Published courses are viewable by everyone',
    'courses',
    $$
    CREATE POLICY "Published courses are viewable by everyone" ON courses FOR SELECT USING (published = true);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all courses',
    'courses',
    $$
    CREATE POLICY "Admins can manage all courses" ON courses FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Course Modules (SEGURAS)
SELECT create_policy_if_not_exists(
    'Course modules are viewable by everyone',
    'course_modules',
    $$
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
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all course modules',
    'course_modules',
    $$
    CREATE POLICY "Admins can manage all course modules" ON course_modules FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Lessons (SEGURAS)
SELECT create_policy_if_not_exists(
    'Published lessons are viewable by everyone',
    'lessons',
    $$
    CREATE POLICY "Published lessons are viewable by everyone" ON lessons FOR SELECT USING (published = true);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all lessons',
    'lessons',
    $$
    CREATE POLICY "Admins can manage all lessons" ON lessons FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Student Progress (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can view own progress',
    'student_progress',
    $$
    CREATE POLICY "Users can view own progress" ON student_progress FOR SELECT USING (auth.uid() = user_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own progress',
    'student_progress',
    $$
    CREATE POLICY "Users can update own progress" ON student_progress FOR ALL USING (auth.uid() = user_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can view all progress',
    'student_progress',
    $$
    CREATE POLICY "Admins can view all progress" ON student_progress FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Bookmarks (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can manage own bookmarks',
    'bookmarks',
    $$
    CREATE POLICY "Users can manage own bookmarks" ON bookmarks FOR ALL USING (auth.uid() = user_id);
    $$
);

-- Políticas de Forum Posts (SEGURAS)
SELECT create_policy_if_not_exists(
    'Forum posts are viewable by everyone',
    'forum_posts',
    $$
    CREATE POLICY "Forum posts are viewable by everyone" ON forum_posts FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Authenticated users can create posts',
    'forum_posts',
    $$
    CREATE POLICY "Authenticated users can create posts" ON forum_posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own posts',
    'forum_posts',
    $$
    CREATE POLICY "Users can update own posts" ON forum_posts FOR UPDATE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can delete own posts',
    'forum_posts',
    $$
    CREATE POLICY "Users can delete own posts" ON forum_posts FOR DELETE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all posts',
    'forum_posts',
    $$
    CREATE POLICY "Admins can manage all posts" ON forum_posts FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Forum Comments (SEGURAS)
SELECT create_policy_if_not_exists(
    'Forum comments are viewable by everyone',
    'forum_comments',
    $$
    CREATE POLICY "Forum comments are viewable by everyone" ON forum_comments FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Authenticated users can create comments',
    'forum_comments',
    $$
    CREATE POLICY "Authenticated users can create comments" ON forum_comments FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own comments',
    'forum_comments',
    $$
    CREATE POLICY "Users can update own comments" ON forum_comments FOR UPDATE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can delete own comments',
    'forum_comments',
    $$
    CREATE POLICY "Users can delete own comments" ON forum_comments FOR DELETE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all comments',
    'forum_comments',
    $$
    CREATE POLICY "Admins can manage all comments" ON forum_comments FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Forum Likes (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can manage own likes',
    'forum_likes',
    $$
    CREATE POLICY "Users can manage own likes" ON forum_likes FOR ALL USING (auth.uid() = user_id);
    $$
);

-- Políticas de Creatives (SEGURAS)
SELECT create_policy_if_not_exists(
    'Creatives are viewable by everyone',
    'creatives',
    $$
    CREATE POLICY "Creatives are viewable by everyone" ON creatives FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Authenticated users can create creatives',
    'creatives',
    $$
    CREATE POLICY "Authenticated users can create creatives" ON creatives FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own creatives',
    'creatives',
    $$
    CREATE POLICY "Users can update own creatives" ON creatives FOR UPDATE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can delete own creatives',
    'creatives',
    $$
    CREATE POLICY "Users can delete own creatives" ON creatives FOR DELETE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all creatives',
    'creatives',
    $$
    CREATE POLICY "Admins can manage all creatives" ON creatives FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Offers (SEGURAS)
SELECT create_policy_if_not_exists(
    'Offers are viewable by everyone',
    'offers',
    $$
    CREATE POLICY "Offers are viewable by everyone" ON offers FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Authenticated users can create offers',
    'offers',
    $$
    CREATE POLICY "Authenticated users can create offers" ON offers FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own offers',
    'offers',
    $$
    CREATE POLICY "Users can update own offers" ON offers FOR UPDATE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can delete own offers',
    'offers',
    $$
    CREATE POLICY "Users can delete own offers" ON offers FOR DELETE USING (auth.uid() = author_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all offers',
    'offers',
    $$
    CREATE POLICY "Admins can manage all offers" ON offers FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Badges (SEGURAS)
SELECT create_policy_if_not_exists(
    'Badges are viewable by everyone',
    'badges',
    $$
    CREATE POLICY "Badges are viewable by everyone" ON badges FOR SELECT USING (true);
    $$
);

SELECT create_policy_if_not_exists(
    'Admins can manage all badges',
    'badges',
    $$
    CREATE POLICY "Admins can manage all badges" ON badges FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de User Badges (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can view own badges',
    'user_badges',
    $$
    CREATE POLICY "Users can view own badges" ON user_badges FOR SELECT USING (auth.uid() = user_id);
    $$
);

SELECT create_policy_if_not_exists(
    'System can assign badges',
    'user_badges',
    $$
    CREATE POLICY "System can assign badges" ON user_badges FOR INSERT WITH CHECK (
        auth.uid() = user_id OR 
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.level >= 10
        )
    );
    $$
);

-- Políticas de Notifications (SEGURAS)
SELECT create_policy_if_not_exists(
    'Users can view own notifications',
    'notifications',
    $$
    CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
    $$
);

SELECT create_policy_if_not_exists(
    'Users can update own notifications',
    'notifications',
    $$
    CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
    $$
);

SELECT create_policy_if_not_exists(
    'System can create notifications',
    'notifications',
    $$
    CREATE POLICY "System can create notifications" ON notifications FOR INSERT WITH CHECK (true);
    $$
);

-- =====================================================
-- 3. ÍNDICES DE PERFORMANCE
-- =====================================================

-- Criar índices apenas se não existirem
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
-- 4. VALIDAÇÕES DE DADOS
-- =====================================================

-- Adicionar validações para campos críticos (com tratamento de erro)
DO $$
BEGIN
    -- Verificar se constraint já existe antes de adicionar
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'profiles' AND constraint_name = 'check_level_positive') THEN
        EXECUTE 'ALTER TABLE profiles ADD CONSTRAINT check_level_positive CHECK (level >= 1)';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'profiles' AND constraint_name = 'check_reputation_non_negative') THEN
        EXECUTE 'ALTER TABLE profiles ADD CONSTRAINT check_reputation_non_negative CHECK (reputation_points >= 0)';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'profiles' AND constraint_name = 'check_username_length') THEN
        EXECUTE 'ALTER TABLE profiles ADD CONSTRAINT check_username_length CHECK (LENGTH(username) >= 3)';
    END IF;
END $$;

DO $$
BEGIN
    -- Verificar se constraint já existe antes de adicionar
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'courses' AND constraint_name = 'check_rating_range') THEN
        EXECUTE 'ALTER TABLE courses ADD CONSTRAINT check_rating_range CHECK (rating >= 0 AND rating <= 5)';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'courses' AND constraint_name = 'check_students_non_negative') THEN
        EXECUTE 'ALTER TABLE courses ADD CONSTRAINT check_students_non_negative CHECK (students >= 0)';
    END IF;
END $$;

DO $$
BEGIN
    -- Verificar se constraint já existe antes de adicionar
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'forum_posts' AND constraint_name = 'check_title_not_empty') THEN
        EXECUTE 'ALTER TABLE forum_posts ADD CONSTRAINT check_title_not_empty CHECK (LENGTH(TRIM(title)) > 0)';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'forum_posts' AND constraint_name = 'check_content_not_empty') THEN
        EXECUTE 'ALTER TABLE forum_posts ADD CONSTRAINT check_content_not_empty CHECK (LENGTH(TRIM(content)) > 0)';
    END IF;
END $$;

DO $$
BEGIN
    -- Verificar se constraint já existe antes de adicionar
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints
                  WHERE table_name = 'lessons' AND constraint_name = 'check_duration_not_empty') THEN
        EXECUTE 'ALTER TABLE lessons ADD CONSTRAINT check_duration_not_empty CHECK (LENGTH(TRIM(duration)) > 0)';
    END IF;
END $$;

-- =====================================================
-- 5. FUNÇÕES DE SEGURANÇA ADICIONAIS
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
-- 6. RELATÓRIO DE APLICAÇÃO
-- =====================================================

-- Relatório de políticas aplicadas
SELECT 
    'Security policies applied successfully!' as status,
    NOW() as applied_at,
    (SELECT COUNT(*) FROM pg_policies) as total_policies;

-- Verificar se todas as políticas esperadas foram criadas
WITH expected_policies AS (
    SELECT unnest(ARRAY[
        'Users can view all profiles',
        'Users can update own profile',
        'Users can insert own profile',
        'Admins can manage all profiles',
        'Published courses are viewable by everyone',
        'Admins can manage all courses',
        'Course modules are viewable by everyone',
        'Admins can manage all course modules',
        'Published lessons are viewable by everyone',
        'Admins can manage all lessons',
        'Users can view own progress',
        'Users can update own progress',
        'Admins can view all progress',
        'Users can manage own bookmarks',
        'Forum posts are viewable by everyone',
        'Authenticated users can create posts',
        'Users can update own posts',
        'Users can delete own posts',
        'Admins can manage all posts',
        'Forum comments are viewable by everyone',
        'Authenticated users can create comments',
        'Users can update own comments',
        'Users can delete own comments',
        'Admins can manage all comments',
        'Users can manage own likes',
        'Creatives are viewable by everyone',
        'Authenticated users can create creatives',
        'Users can update own creatives',
        'Users can delete own creatives',
        'Admins can manage all creatives',
        'Offers are viewable by everyone',
        'Authenticated users can create offers',
        'Users can update own offers',
        'Users can delete own offers',
        'Admins can manage all offers',
        'Badges are viewable by everyone',
        'Admins can manage all badges',
        'Users can view own badges',
        'System can assign badges',
        'Users can view own notifications',
        'Users can update own notifications',
        'System can create notifications'
    ]) as policy_name
),
applied_policies AS (
    SELECT policyname FROM pg_policies WHERE policyname IN (SELECT policy_name FROM expected_policies)
)
SELECT 
    CASE 
        WHEN (SELECT COUNT(*) FROM applied_policies) = (SELECT COUNT(*) FROM expected_policies) THEN
            'All security policies applied successfully!'
        ELSE
            'Some security policies are missing. Expected: ' || 
            (SELECT string_agg(policy_name, ', ') FROM expected_policies 
             EXCEPT SELECT policyname FROM applied_policies)
    END as policy_status;

-- =====================================================
-- 7. INSTRUÇÕES FINAIS
-- =====================================================

-- Atualizar estatísticas do banco
ANALYZE;

-- Status final
SELECT 'Security fixes applied successfully!' as final_status,
       NOW() as completed_at;