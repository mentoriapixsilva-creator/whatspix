import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, KeyRound, Eye, EyeOff } from 'lucide-react'; // Importar Eye e EyeOff
import { supabase } from '../lib/supabase';

export const Auth = () => {
  // Removido isSignUp, agora a tela é sempre de login
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  // Credenciais predefinidas
  const [email, setEmail] = useState('whatspix@gmail.com');
  const [password, setPassword] = useState('Whatspix123');
  // Removido username e displayName
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { signIn } = useAuth(); // Removido signUp

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    console.log('🚀 Iniciando submit do formulário:', {
      isForgotPassword,
      email: email ? email.substring(0, 3) + '***' : 'vazio',
      hasPassword: !!password,
    });

    try {
      if (isForgotPassword) {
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
      } else { // Agora é sempre login
        console.log('🔐 Processando login...');
        await signIn(email, password);
        console.log('✅ Login processado com sucesso');
      }
    } catch (err: any) {
      console.error('❌ Erro de autenticação geral:', err);
      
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
    // Manter email e senha predefinidos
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
            <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg text-sm mt-4">
              {success}
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm mt-4">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#25d366] text-white py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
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
        {/* Removido campos de username e displayName */}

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
                <Eye size={20} />
              ) : (
                <EyeOff size={20} />
              )}
            </button>
          </div>
        </div>

        {success && (
          <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg text-sm mt-4">
            {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm mt-4">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#25d366] text-white py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
        >
          {loading ? (
            'Carregando...'
          ) : (
            <>
              <LogIn size={20} />
              Entrar
            </>
          )}
        </button>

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

        {/* Removido botão de cadastro */}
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
            {isForgotPassword ? 'Recuperação de senha' : 'Entre na comunidade'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {renderForm()}
        </form>
      </div>
    </div>
  );
};