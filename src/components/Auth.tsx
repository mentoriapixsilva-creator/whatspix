import { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const Auth = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [attempts, setAttempts] = useState(0);
  
  // Campos sem autofill em produção
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/profile';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Limpa mensagens globais apenas ao tentar novamente
    setError('');
    setSuccess('');
    setLoading(true);
    setEmailError('');
    setPasswordError('');

    // Validação simples no cliente
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!isValidEmail) {
      setEmailError('Email inválido');
      setLoading(false);
      emailRef.current?.focus();
      return;
    }

    if (!password || password.length < 6) {
      setPasswordError('Senha deve ter ao menos 6 caracteres');
      setLoading(false);
      passwordRef.current?.focus();
      return;
    }

    try {
      await signIn(email, password);
      setSuccess('Login realizado com sucesso!');
      // Redireciona para a rota original ou perfil
      navigate(from, { replace: true });
    } catch (err: any) {
      // Exibir mensagem de erro detalhada quando disponível (ex.: provedor desativado)
      const msg = (err?.message || '').trim();
      setError(msg || 'Credenciais incorretas');
      setAttempts((a) => a + 1);
      // Foco automático no campo mais provável para correção
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#075e54] to-[#128c7e] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <img
            src="https://img.freepik.com/vetores-premium/icone-do-whatsapp-rede-social-para-mensagens-editorial-ilustracao-vetorial-vinnytsia-ucrania-9-de-junho-de-2022_350225-70.jpg?semt=ais_hybrid&w=740&q=80"
            alt="WhatsApp Logo"
            className="w-16 h-16 rounded-full object-cover mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Gil WhatsPix</h1>
          <p className="text-gray-600">
            Entre na comunidade com suas credenciais
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              ref={emailRef}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
              placeholder="seu@email.com"
            />
            {emailError && (
              <div className="mt-2 text-sm text-red-600">{emailError}</div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Senha
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                ref={passwordRef}
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none transition"
                placeholder="Sua senha"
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
            {passwordError && (
              <div className="mt-2 text-sm text-red-600">{passwordError}</div>
            )}
          </div>

          {success && (
            <div className="bg-green-50 text-green-600 px-4 py-3 rounded-lg text-sm">
              {success}
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm" role="alert" aria-live="polite">
              {error}
              {attempts > 0 && (
                <span className="ml-2 text-xs text-red-700">Tentativas falhas: {attempts}</span>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#25d366] text-white py-3 rounded-lg font-medium hover:bg-[#1fbd59] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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
        </form>
      </div>
    </div>
  );
};