import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, UserPlus, KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

export const Auth = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { signIn, signUp } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    console.log('🚀 Iniciando submit do formulário:', {
      isSignUp,
      isForgotPassword,
      email: email ? email.substring(0, 3) + '***' : 'vazio',
      hasPassword: !!password,
      username: isSignUp ? username : 'N/A',
      displayName: isSignUp ? displayName : 'N/A'
    });

    try {
      if (isForgotPassword) {
        // Implementar recuperação de senha
        console.log('📧 Processando recuperação de senha...');
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin,
          });
          
          if (error) throw error;
          
          console.log('✅ Email de recuperação enviado com sucesso');
          setSuccess('Instruções de recuperação de senha foram enviadas para seu email.');
        } catch (err: any) {
          console.error('❌ Erro na recuperação de senha:', err);
          setError('Não foi possível enviar o email de recuperação. Verifique se o email está correto.');
        }
      } else if (isSignUp) {
        console.log('👤 Processando cadastro de novo usuário...');
        try {
          await signUp(email, password, username, displayName);
          console.log('✅ Cadastro realizado com sucesso');
          setSuccess('Conta criada com sucesso! Você já pode fazer login.');
          setIsSignUp(false);
        } catch (signUpErr: any) {
          console.error('❌ Erro no cadastro:', signUpErr);
          // Se o erro for de usuário já existente, sugerir login
          if (signUpErr.message.includes('already been registered') ||
              signUpErr.message.includes('already registered') ||
              signUpErr.message.includes('user_already_exists')) {
            setError('Este email já está registrado. Tente fazer login.');
            setIsSignUp(false); // Muda para o modo de login
          } else if (signUpErr.message.includes('weak password')) {
            setError('A senha é muito fraca. Use pelo menos 6 caracteres.');
          } else if (signUpErr.message.includes('invalid email')) {
            setError('Email inválido. Verifique o formato do email.');
          } else {
            throw signUpErr; // Repassa o erro para ser tratado abaixo
          }
        }
      } else {
        console.log('🔐 Processando login...');
        await signIn(email, password);
        console.log('✅ Login processado com sucesso');
      }
    } catch (err: any) {
      console.error('❌ Erro de autenticação geral:', err);
      
      // Mensagens de erro mais específicas e amigáveis
      if (err.message.includes('Invalid login credentials') ||
          err.message.includes('Invalid credentials') ||
          err.message.includes('invalid_credentials')) {
        setError('Email ou senha incorretos. Verifique suas credenciais.');
      } else if (err.message.includes('Email not confirmed') ||
                 err.message.includes('email_not_confirmed')) {
        setError('Email não confirmado. Verifique sua caixa de entrada e spam.');
      } else if (err.message.includes('network') ||
                 err.message.includes('fetch') ||
                 err.message.includes('connection')) {
        setError('Erro de conexão. Verifique sua internet e tente novamente.');
      } else if (err.message.includes('already been registered') ||
                 err.message.includes('already registered')) {
        setError('Este email já está registrado. Tente fazer login.');
        setIsSignUp(false); // Muda para o modo de login
      } else if (err.message.includes('too many requests') ||
                 err.message.includes('rate limit')) {
        setError('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
      } else if (err.message.includes('Todos os campos são obrigatórios')) {
        setError('Por favor, preencha todos os campos obrigatórios.');
      } else if (err.message.includes('A senha deve ter pelo menos 6 caracteres')) {
        setError('A senha deve ter pelo menos 6 caracteres.');
      } else if (err.message.includes('Email inválido')) {
        setError('Formato de email inválido. Verifique e tente novamente.');
      } else {
        setError(err.message || 'Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setLoading(false);
      console.log('🏁 Processo de autenticação finalizado');
    }
  };

  const resetForm = () => {
    setError('');
    setSuccess('');
    setPassword('');
  };

  // Renderização condicional baseada no estado atual
  const renderForm = () => {
    if (isForgotPassword) {
      return (
        <>
          <div className="text-center mb-6">
            <KeyRound size={40} className="mx-auto text-[#25d366] mb-2" />
            <h2 className="text-xl font-semibold">Recuperar Senha</h2>
            <p className="text-gray-600 text-sm mt-1">
              Enviaremos instruções para seu email
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
              placeholder="seu@email.com"
            />
          </div>

          {success && (
            <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg text-sm">
              {success}
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#25d366] text-white py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? 'Enviando...' : 'Enviar instruções'}
          </button>

          <div className="mt-4 text-center">
            <button
              onClick={() => {
                setIsForgotPassword(false);
                resetForm();
              }}
              className="text-[#075e54] hover:text-[#128c7e] font-medium transition"
            >
              Voltar para o login
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        {isSignUp && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome de usuário
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
                placeholder="seunome"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome de exibição
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
                placeholder="Seu Nome Completo"
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
            placeholder="seu@email.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Senha
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
              placeholder="••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              tabIndex={-1}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                  <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {success && (
          <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#25d366] text-white py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            'Carregando...'
          ) : isSignUp ? (
            <>
              <UserPlus size={20} />
              Criar conta
            </>
          ) : (
            <>
              <LogIn size={20} />
              Entrar
            </>
          )}
        </button>

        {!isSignUp && (
          <div className="mt-2 text-center">
            <button
              onClick={() => {
                setIsForgotPassword(true);
                resetForm();
              }}
              className="text-sm text-[#075e54] hover:text-[#128c7e] transition"
            >
              Esqueceu sua senha?
            </button>
          </div>
        )}

        <div className="mt-4 text-center">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              resetForm();
            }}
            className="text-[#075e54] hover:text-[#128c7e] font-medium transition"
          >
            {isSignUp ? 'Já tem uma conta? Entre' : 'Não tem conta? Cadastre-se'}
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <img
            src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
            alt="WhatsApp Logo"
            className="w-16 h-16 rounded-full object-cover"
          />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Gil WhatsPix</h1>
          <p className="text-gray-600">
            {isForgotPassword ? 'Recuperação de senha' : isSignUp ? 'Crie sua conta' : 'Entre na comunidade'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {renderForm()}
        </form>
      </div>
    </div>
  );
};
