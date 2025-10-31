-- Script para criar o usuário administrador do sistema
-- Execute este script no SQL Editor do Supabase com privilégios de administrador

-- Primeiro, crie o usuário na tabela auth.users
-- Isso precisa ser feito usando a API de admin do Supabase ou através do dashboard

-- Depois de criar o usuário auth, execute esta query para criar o perfil
-- Substitua USER_ID pelo ID real do usuário criado

-- Inserir perfil do administrador (substitua USER_ID pelo ID real)
INSERT INTO profiles (
  id,
  username,
  display_name,
  bio,
  reputation_points,
  level,
  created_at,
  updated_at
) VALUES (
  'USER_ID_AQUI', -- Substitua pelo ID real do usuário auth.users
  'admin',
  'Administrador do Sistema',
  'Administrador principal do Gil WhatsPix',
  1000,
  10,
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET
  username = EXCLUDED.username,
  display_name = EXCLUDED.display_name,
  bio = EXCLUDED.bio,
  reputation_points = EXCLUDED.reputation_points,
  level = EXCLUDED.level,
  updated_at = NOW();

-- Nota: O email do administrador deve ser: mentoriapixsilva@gmail.com
-- A senha deve ser: 91189127Gil@
-- 
-- Para criar o usuário via API do Supabase Admin:
-- POST https://slewenpfhdpawfvqddxe.supabase.co/auth/v1/admin/users
-- Headers: {
--   "Authorization": "Bearer SERVICE_KEY",
--   "Content-Type": "application/json"
-- }
-- Body: {
--   "email": "mentoriapixsilva@gmail.com",
--   "password": "91189127Gil@",
--   "email_confirm": true,
--   "user_metadata": {
--     "username": "admin",
--     "display_name": "Administrador"
--   }
-- }