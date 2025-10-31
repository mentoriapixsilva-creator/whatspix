-- Dados de exemplo para popular o banco de dados
-- Execute este script após executar o schema.sql

-- Inserir módulos para o primeiro curso (WhatsApp Business API)
INSERT INTO course_modules (course_id, name, title, description, image, order_index) 
SELECT 
  c.id,
  'fundamentos',
  'Domínio os Fundamentos',
  'Aprenda os conceitos básicos e fundamentos essenciais do WhatsApp Business API.',
  '📱',
  1
FROM courses c WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado';

INSERT INTO course_modules (course_id, name, title, description, image, order_index) 
SELECT 
  c.id,
  'configuracao',
  'Configuração Avançada',
  'Configure sua conta e ambiente de desenvolvimento para usar a API.',
  '⚙️',
  2
FROM courses c WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado';

INSERT INTO course_modules (course_id, name, title, description, image, order_index) 
SELECT 
  c.id,
  'integracao',
  'Integração e Automação',
  'Integre a API com seus sistemas e automatize processos.',
  '🔗',
  3
FROM courses c WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado';

-- Inserir aulas para o módulo "Domínio os Fundamentos"
INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Introdução ao WhatsApp Business',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '16:00',
  1,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'fundamentos';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Configurando sua Conta Business',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '12:30',
  2,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'fundamentos';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Primeiros Passos com a API',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '18:45',
  3,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'fundamentos';

-- Inserir aulas para o módulo "Configuração Avançada"
INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Webhooks e Eventos',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '22:15',
  1,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'configuracao';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Autenticação e Segurança',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '19:30',
  2,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'configuracao';

-- Inserir aulas para o módulo "Integração e Automação"
INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Integrando com CRM',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '25:00',
  1,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'integracao';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Automação de Mensagens',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '20:45',
  2,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'WhatsApp Business API - Do Básico ao Avançado' AND cm.name = 'integracao';

-- Inserir módulos e aulas para o segundo curso (Automação de Vendas)
INSERT INTO course_modules (course_id, name, title, description, image, order_index) 
SELECT 
  c.id,
  'estrategias',
  'Estratégias de Vendas',
  'Aprenda as melhores estratégias para vender via WhatsApp.',
  '💰',
  1
FROM courses c WHERE c.title = 'Automação de Vendas com WhatsApp';

INSERT INTO course_modules (course_id, name, title, description, image, order_index) 
SELECT 
  c.id,
  'automacao',
  'Automação Inteligente',
  'Configure automações que convertem leads em vendas.',
  '🤖',
  2
FROM courses c WHERE c.title = 'Automação de Vendas com WhatsApp';

-- Aulas para Estratégias de Vendas
INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Funil de Vendas no WhatsApp',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '14:20',
  1,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'Automação de Vendas com WhatsApp' AND cm.name = 'estrategias';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Técnicas de Conversão',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '16:45',
  2,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'Automação de Vendas com WhatsApp' AND cm.name = 'estrategias';

-- Aulas para Automação Inteligente
INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Configurando Fluxos Automatizados',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '18:30',
  1,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'Automação de Vendas com WhatsApp' AND cm.name = 'automacao';

INSERT INTO lessons (module_id, title, video_url, duration, order_index, published)
SELECT 
  cm.id,
  'Métricas e Otimização',
  'https://www.youtube.com/embed/dQw4w9WgXcQ',
  '21:15',
  2,
  true
FROM course_modules cm 
JOIN courses c ON c.id = cm.course_id 
WHERE c.title = 'Automação de Vendas com WhatsApp' AND cm.name = 'automacao';

-- Inserir alguns posts de exemplo no fórum
INSERT INTO forum_posts (author_id, category, title, content, views, likes) VALUES
('6e268005-2d92-488c-9f18-8687a2603979', 'Dúvidas Técnicas', 'Como configurar webhook corretamente?', 'Estou tendo dificuldades para configurar o webhook da API do WhatsApp. Alguém pode me ajudar?', 45, 8),
('6e268005-2d92-488c-9f18-8687a2603979', 'Compartilhamento', 'Minha primeira automação funcionou!', 'Pessoal, consegui criar minha primeira automação seguindo o curso. Muito obrigado!', 32, 12),
('6e268005-2d92-488c-9f18-8687a2603979', 'Dúvidas Técnicas', 'Erro 401 na autenticação', 'Estou recebendo erro 401 ao tentar fazer chamadas para a API. O que pode ser?', 28, 5),
('6e268005-2d92-488c-9f18-8687a2603979', 'Compartilhamento', 'Template de mensagem que converte muito', 'Criei um template que está convertendo 35% dos leads. Vou compartilhar aqui!', 67, 23);

-- Inserir algumas ofertas de exemplo
INSERT INTO offers (author_id, title, description, budget, deadline, type) VALUES
('6e268005-2d92-488c-9f18-8687a2603979', 'Preciso de chatbot para e-commerce', 'Busco desenvolvedor para criar chatbot inteligente para minha loja online. Deve integrar com estoque e pagamentos.', 'R$ 2.500 - R$ 5.000', '30 dias', 'Desenvolvimento'),
('6e268005-2d92-488c-9f18-8687a2603979', 'Configuração de WhatsApp Business API', 'Preciso de ajuda para configurar a API do WhatsApp Business na minha empresa. Urgente!', 'R$ 500 - R$ 1.000', '7 dias', 'Consultoria'),
('6e268005-2d92-488c-9f18-8687a2603979', 'Automação de atendimento ao cliente', 'Quero automatizar o atendimento da minha empresa usando WhatsApp. Busco profissional experiente.', 'R$ 1.500 - R$ 3.000', '21 dias', 'Automação');

-- Inserir alguns criativos de exemplo
INSERT INTO creatives (author_id, title, description, price, downloads, rating, thumbnail, category, file_url) VALUES
('6e268005-2d92-488c-9f18-8687a2603979', 'Pack de Templates de Vendas', '50 templates prontos para usar em campanhas de vendas via WhatsApp', 'R$ 47,00', 156, 4.8, 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg', 'Templates', 'https://example.com/templates-vendas.zip'),
('6e268005-2d92-488c-9f18-8687a2603979', 'Fluxograma de Atendimento', 'Fluxograma completo para estruturar seu atendimento no WhatsApp Business', 'R$ 29,00', 89, 4.6, 'https://images.pexels.com/photos/3184357/pexels-photo-3184357.jpeg', 'Fluxogramas', 'https://example.com/fluxograma.pdf'),
('6e268005-2d92-488c-9f18-8687a2603979', 'Scripts de Conversão', 'Scripts testados e aprovados para aumentar suas vendas via WhatsApp', 'R$ 67,00', 234, 4.9, 'https://images.pexels.com/photos/270348/pexels-photo-270348.jpeg', 'Scripts', 'https://example.com/scripts.docx');