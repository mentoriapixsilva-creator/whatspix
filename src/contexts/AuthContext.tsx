import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Tipos para o sistema mock
interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  avatar?: string;
}

interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  reputation_points: number;
  level: number;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  setProfile: (profile: Profile | null) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

// Usuários mock para demonstração
const MOCK_USERS: User[] = [
  {
    id: '1',
    email: 'whatspix@gmail.com',
    name: 'Administrador',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4?w=400&h=400&fit=crop&crop=faces&w=400&h=400&q=80'
  },
  {
    id: '2',
    email: 'usuario@exemplo.com',
    name: 'Usuário Demo',
    role: 'user',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2?w=400&h=400&fit=crop&crop=faces&w=400&h=400&q=80'
  }
];

// Perfis mock correspondentes
const MOCK_PROFILES: Record<string, Profile> = {
  '1': {
    id: '1',
    username: 'admin',
    display_name: 'Administrador',
    bio: 'Administrador principal do Gil WhatsPix',
    reputation_points: 1000,
    level: 10,
    avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4?w=400&h=400&fit=crop&crop=faces&w=400&h=400&q=80',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  '2': {
    id: '2',
    username: 'usuario_demo',
    display_name: 'Usuário Demo',
    bio: 'Usuário de demonstração do Gil WhatsPix',
    reputation_points: 100,
    level: 3,
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2?w=400&h=400&fit=crop&crop=faces&w=400&h=400&q=80',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Verificar se há sessão salva no localStorage ao carregar
  useEffect(() => {
    const savedUser = localStorage.getItem('whatspix_user');
    const savedProfile = localStorage.getItem('whatspix_profile');

    if (savedUser && savedProfile) {
      try {
        const userData = JSON.parse(savedUser);
        const profileData = JSON.parse(savedProfile);
        setUser(userData);
        setProfile(profileData);
      } catch (error) {
        console.error('Erro ao carregar dados do localStorage:', error);
        localStorage.removeItem('whatspix_user');
        localStorage.removeItem('whatspix_profile');
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    
    try {
      // Simular delay de autenticação
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Buscar usuário mock
      const mockUser = MOCK_USERS.find(u => u.email === email);
      
      if (!mockUser) {
        throw new Error('Email ou senha incorretos');
      }
      
      // Senha mock simples (em produção, usar hash)
      if (password !== 'Whatspix123') {
        throw new Error('Email ou senha incorretos');
      }
      
      // Buscar perfil correspondente
      const mockProfile = MOCK_PROFILES[mockUser.id];
      
      if (!mockProfile) {
        throw new Error('Perfil não encontrado');
      }
      
      // Salvar no localStorage
      localStorage.setItem('whatspix_user', JSON.stringify(mockUser));
      localStorage.setItem('whatspix_profile', JSON.stringify(mockProfile));
      
      setUser(mockUser);
      setProfile(mockProfile);
      
    } catch (error: any) {
      throw new Error(error.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem('whatspix_user');
    localStorage.removeItem('whatspix_profile');
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, setProfile, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};