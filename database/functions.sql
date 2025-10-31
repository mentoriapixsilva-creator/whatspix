-- Funções RPC para o Supabase
-- Execute este script no SQL Editor do Supabase após executar o schema.sql

-- Função para incrementar visualizações de um post
CREATE OR REPLACE FUNCTION increment_post_views(post_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE forum_posts 
  SET views = views + 1 
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql;

-- Função para incrementar likes de um post
CREATE OR REPLACE FUNCTION increment_post_likes(post_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE forum_posts 
  SET likes = likes + 1 
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql;

-- Função para decrementar likes de um post
CREATE OR REPLACE FUNCTION decrement_post_likes(post_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE forum_posts 
  SET likes = GREATEST(likes - 1, 0) 
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql;

-- Função para incrementar downloads de um criativo
CREATE OR REPLACE FUNCTION increment_creative_downloads(creative_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE creatives 
  SET downloads = downloads + 1 
  WHERE id = creative_id;
END;
$$ LANGUAGE plpgsql;

-- Função para calcular progresso total do usuário em um curso
CREATE OR REPLACE FUNCTION calculate_course_progress(user_id UUID, course_id UUID)
RETURNS DECIMAL(5,2) AS $$
DECLARE
  total_lessons INTEGER;
  completed_lessons INTEGER;
  progress_percentage DECIMAL(5,2);
BEGIN
  -- Contar total de aulas do curso
  SELECT COUNT(DISTINCT l.id) INTO total_lessons
  FROM lessons l
  JOIN course_modules cm ON l.module_id = cm.id
  WHERE cm.course_id = course_id;
  
  -- Contar aulas completadas pelo usuário
  SELECT COUNT(DISTINCT sp.lesson_id) INTO completed_lessons
  FROM student_progress sp
  JOIN lessons l ON sp.lesson_id = l.id
  JOIN course_modules cm ON l.module_id = cm.id
  WHERE sp.user_id = user_id 
    AND cm.course_id = course_id 
    AND sp.completed = true;
  
  -- Calcular percentual
  IF total_lessons = 0 THEN
    RETURN 0;
  END IF;
  
  progress_percentage := (completed_lessons::DECIMAL / total_lessons::DECIMAL) * 100;
  
  RETURN progress_percentage;
END;
$$ LANGUAGE plpgsql;

-- Função para atualizar nível do usuário baseado em pontos
CREATE OR REPLACE FUNCTION update_user_level(user_id UUID)
RETURNS VOID AS $$
DECLARE
  current_points INTEGER;
  new_level INTEGER;
BEGIN
  -- Buscar pontos atuais do usuário
  SELECT reputation_points INTO current_points
  FROM profiles
  WHERE id = user_id;
  
  -- Calcular novo nível (cada 100 pontos = 1 nível)
  new_level := GREATEST(FLOOR(current_points / 100) + 1, 1);
  
  -- Atualizar nível se for diferente
  UPDATE profiles
  SET level = new_level,
      updated_at = NOW()
  WHERE id = user_id
    AND level != new_level;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar nível automaticamente quando pontos mudam
CREATE OR REPLACE FUNCTION update_level_on_points_change()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM update_user_level(NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger
DROP TRIGGER IF EXISTS trigger_update_level_on_points_change ON profiles;
CREATE TRIGGER trigger_update_level_on_points_change
  AFTER UPDATE OF reputation_points ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_level_on_points_change();

-- Função para buscar estatísticas detalhadas do curso
CREATE OR REPLACE FUNCTION get_course_statistics(course_id UUID)
RETURNS TABLE(
  total_students BIGINT,
  total_lessons INTEGER,
  completed_lessons BIGINT,
  average_progress DECIMAL(5,2),
  completion_rate DECIMAL(5,2)
) AS $$
BEGIN
  RETURN QUERY
  WITH course_stats AS (
    SELECT 
      COUNT(DISTINCT sp.user_id) as total_students,
      COUNT(DISTINCT l.id) as total_lessons,
      COUNT(DISTINCT CASE WHEN sp.completed = true THEN sp.lesson_id END) as completed_lessons
    FROM courses c
    LEFT JOIN course_modules cm ON c.id = cm.course_id
    LEFT JOIN lessons l ON cm.id = l.module_id
    LEFT JOIN student_progress sp ON l.id = sp.lesson_id
    WHERE c.id = course_id
  )
  SELECT 
    cs.total_students,
    cs.total_lessons,
    cs.completed_lessons,
    CASE 
      WHEN cs.total_lessons > 0 THEN (cs.completed_lessons::DECIMAL / cs.total_lessons) * 100 
      ELSE 0 
    END as average_progress,
    CASE 
      WHEN cs.total_students > 0 THEN (cs.completed_lessons::DECIMAL / (cs.total_students * cs.total_lessons)) * 100 
      ELSE 0 
    END as completion_rate
  FROM course_stats cs;
END;
$$ LANGUAGE plpgsql;

-- Função para buscar posts populares do fórum
CREATE OR REPLACE FUNCTION get_popular_forum_posts(limit_count INTEGER DEFAULT 10)
RETURNS TABLE(
  id UUID,
  title TEXT,
  category TEXT,
  author_id UUID,
  author_name TEXT,
  views BIGINT,
  likes BIGINT,
  comments_count BIGINT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    fp.id,
    fp.title,
    fp.category,
    fp.author_id,
    p.display_name as author_name,
    fp.views,
    fp.likes,
    COUNT(fc.id) as comments_count,
    fp.created_at
  FROM forum_posts fp
  JOIN profiles p ON fp.author_id = p.id
  LEFT JOIN forum_comments fc ON fp.id = fc.post_id
  GROUP BY fp.id, fp.title, fp.category, fp.author_id, p.display_name, fp.views, fp.likes, fp.created_at
  ORDER BY (fp.likes + fp.views + COUNT(fc.id)) DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- Função para buscar criativos populares
CREATE OR REPLACE FUNCTION get_popular_creatives(limit_count INTEGER DEFAULT 10)
RETURNS TABLE(
  id UUID,
  title TEXT,
  category TEXT,
  author_id UUID,
  author_name TEXT,
  downloads BIGINT,
  rating DECIMAL(2,1),
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.title,
    c.category,
    c.author_id,
    p.display_name as author_name,
    c.downloads,
    c.rating,
    c.created_at
  FROM creatives c
  JOIN profiles p ON c.author_id = p.id
  ORDER BY (c.downloads * 0.7 + c.rating * 10 * 0.3) DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;