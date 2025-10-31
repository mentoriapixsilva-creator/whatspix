import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';
import { profilesService } from '../services/supabaseService';

interface User {
  id: string;
  email: string;
  created_at: string;
}

interface Session {
  user: User;
  access_token: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  setProfile: (profile: Profile | null) => void;
  signUp: (email: string, password: string, username: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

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
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    let isMounted = true;
    let authStateProcessed = false;

    const getSession = async () => {
      try {
        console.log('🔍 Verificando sessão existente...');
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!isMounted) return;
        
        if (error) {
          console.error('❌ Erro ao obter sessão:', error);
          setSession(null);
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        if (session && session.user) {
          console.log('✅ Sessão encontrada:', session.user.email);
          setSession(session as Session);
          setUser(session.user as User);
          
          // Buscar perfil do usuário com timeout
          try {
            const profilePromise = profilesService.getProfile(session.user.id);
            const timeoutPromise = new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Timeout ao buscar perfil')), 5000)
            );
            
            const profile = await Promise.race([profilePromise, timeoutPromise]) as Profile | null;
            
            if (isMounted) {
              if (profile) {
                console.log('✅ Perfil carregado:', profile.display_name);
                setProfile(profile);
              } else {
                console.warn('⚠️ Perfil não encontrado para o usuário:', session.user.id);
                setProfile(null);
              }
            }
          } catch (error) {
            console.error('❌ Erro ao buscar perfil do usuário:', error);
            if (isMounted) {
              setProfile(null);
            }
          }
        } else {
          console.log('🔍 Nenhuma sessão ativa encontrada');
          if (isMounted) {
            setSession(null);
            setUser(null);
            setProfile(null);
          }
        }
      } catch (error) {
        console.error('❌ Erro crítico ao verificar sessão:', error);
        if (isMounted) {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (isMounted && !authStateProcessed) {
          setLoading(false);
        }
      }
    };

    getSession();

    // Escutar mudanças na autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('🔄 Mudança no estado de autenticação:', event, session?.user?.email);
        authStateProcessed = true;
        
        if (!isMounted) return;
        
        // Garantir que loading seja definido como false imediatamente
        setLoading(false);
        
        if (session && session.user) {
          setSession(session as Session);
          setUser(session.user as User);
          
          // Buscar perfil do usuário com retry
          const fetchProfileWithRetry = async (retries = 2): Promise<Profile | null> => {
            try {
              const profile = await profilesService.getProfile(session.user.id);
              return profile;
            } catch (error) {
              console.error(`❌ Erro ao buscar perfil (tentativa ${3 - retries}):`, error);
              if (retries > 0) {
                await new Promise(resolve => setTimeout(resolve, 1000));
                return fetchProfileWithRetry(retries - 1);
              }
              return null;
            }
          };
          
          try {
            const profile = await fetchProfileWithRetry();
            if (isMounted) {
              if (profile) {
                console.log('✅ Perfil carregado após auth change:', profile.display_name);
                setProfile(profile);
              } else {
                console.warn('⚠️ Perfil não encontrado após auth change:', session.user.id);
                setProfile(null);
              }
            }
          } catch (error) {
            console.error('❌ Erro crítico ao buscar perfil após auth change:', error);
            if (isMounted) {
              setProfile(null);
            }
          }
        } else {
          console.log('🔍 Logout detectado, limpando estado');
          if (isMounted) {
            setSession(null);
            setUser(null);
            setProfile(null);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, username: string, displayName: string) => {
    console.log('🔐 Iniciando processo de signup:', { email, username, displayName });
    setLoading(true);
    
    try {
      // Validar dados antes de enviar
      if (!email || !password || !username || !displayName) {
        throw new Error('Todos os campos são obrigatórios');
      }
      
      if (password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres');
      }

      console.log('📤 Enviando requisição para Supabase Auth...');
      // Criar usuário no Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username,
            display_name: displayName,
          }
        }
      });

      if (error) {
        console.error('❌ Erro no Supabase Auth:', error);
        throw error;
      }

      console.log('✅ Usuário criado no Supabase Auth:', data.user?.id);
      
      if (data.user) {
        console.log('👤 Criando perfil na tabela profiles...');
        // Criar perfil na tabela profiles
        const newProfile: Omit<Profile, 'created_at' | 'updated_at'> = {
          id: data.user.id,
          username,
          display_name: displayName,
          bio: '',
          reputation_points: 0,
          level: 1,
          avatar_url: undefined,
        };

        const profileResult = await profilesService.createProfile(newProfile);
        if (profileResult) {
          console.log('✅ Perfil criado com sucesso:', profileResult.display_name);
        } else {
          console.warn('⚠️ Falha ao criar perfil, mas usuário foi criado');
        }
      }
    } catch (error: any) {
      console.error('❌ Erro completo no signup:', error);
      throw new Error(error.message || 'Erro ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    console.log('🔐 Iniciando processo de login:', { email });
    setLoading(true);
    
    try {
      // Validar dados antes de enviar
      if (!email || !password) {
        throw new Error('Email e senha são obrigatórios');
      }

      console.log('📤 Enviando requisição de login para Supabase...');
      
      // Tentar login normal
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('❌ Erro de login Supabase:', error);
        throw error;
      }

      console.log('✅ Login realizado com sucesso:', data.user?.email);
      console.log('🔄 Aguardando carregamento do perfil via auth state change...');

      // O perfil será carregado automaticamente pelo listener de auth state change
      // Adicionar timeout para evitar loading infinito
      setTimeout(() => {
        if (loading) {
          console.warn('⚠️ Timeout: Loading ainda true após 10 segundos, forçando false');
          setLoading(false);
        }
      }, 10000);
      
    } catch (error: any) {
      console.error('❌ Erro completo de autenticação:', error);
      throw new Error(error.message || 'Erro ao fazer login. Verifique suas credenciais.');
    } finally {
      // Não definir setLoading(false) aqui, deixar para o auth state change
      // para evitar condição de corrida
      console.log('🏁 Função signIn finalizada');
    }
  };

  const signOut = async () => {
    console.log('🚪 Iniciando processo de logout...');
    setLoading(true);
    
    try {
      await supabase.auth.signOut();
      console.log('✅ Logout realizado com sucesso');
      // O estado será limpo automaticamente pelo listener de auth state change
    } catch (error: any) {
      console.error('❌ Erro ao fazer logout:', error);
      throw new Error('Erro ao sair. Tente novamente.');
    } finally {
      // Forçar loading false após um tempo para evitar problemas
      setTimeout(() => {
        setLoading(false);
      }, 1000);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, setProfile, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
