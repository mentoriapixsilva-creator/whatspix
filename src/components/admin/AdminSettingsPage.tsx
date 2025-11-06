import { useState, useEffect } from 'react';
import { Settings, Save, Bell, Shield, Palette, Globe, Database, Moon, Sun, Upload, X, Eye, EyeOff, LogOut } from 'lucide-react';
import ConfirmModal from '../ConfirmModal';
import { appSettingsService } from '../../services/supabaseService';
import { supabase } from '../../lib/supabase';
import { uploadLogo } from '../../services/storageService';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface SystemSettings {
  siteName: string;
  siteDescription: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  maintenanceMode: boolean;
  theme: 'light' | 'dark' | 'auto';
  language: string;
  backupFrequency: string;
  logoUrl: string;
}

interface PasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const AdminSettingsPage = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'general' | 'security' | 'appearance'>('general');
  const [settings, setSettings] = useState<SystemSettings>({
    siteName: 'Gil WhatsPix',
    siteDescription: '',
    emailNotifications: true,
    pushNotifications: false,
    maintenanceMode: false,
    theme: 'light',
    language: 'pt-BR',
    backupFrequency: 'daily',
    logoUrl: ''
  });

  const [passwordData, setPasswordData] = useState<PasswordData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const [logoPreview, setLogoPreview] = useState<string>('');
  const [confirmState, setConfirmState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedSettings = await appSettingsService.getSetting<SystemSettings>('system_settings');
        if (savedSettings) {
          setSettings(savedSettings);
          if (savedSettings.logoUrl) {
            setLogoPreview(savedSettings.logoUrl);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleSaveSettings = async () => {
    try {
      await appSettingsService.setSetting('system_settings', settings);
      setConfirmState({
        open: true,
        title: 'Configurações Salvas',
        message: 'As configurações foram salvas com sucesso!',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      setConfirmState({
        open: true,
        title: 'Erro ao Salvar',
        message: 'Ocorreu um erro ao salvar as configurações. Tente novamente.',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setConfirmState({
        open: true,
        title: 'Senha inválida',
        message: 'As senhas não coincidem!',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      setConfirmState({
        open: true,
        title: 'Senha inválida',
        message: 'A senha deve ter pelo menos 6 caracteres!',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (error) {
        throw error;
      }

      setConfirmState({
        open: true,
        title: 'Senha Alterada',
        message: 'Sua senha foi alterada com sucesso!',
        onConfirm: () => {
          setConfirmState(prev => ({ ...prev, open: false }));
          setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        }
      });
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      setConfirmState({
        open: true,
        title: 'Erro ao Alterar Senha',
        message: error.message || 'Ocorreu um erro ao alterar a senha. Tente novamente.',
        onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
      });
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar tipo de arquivo
      if (!file.type.startsWith('image/')) {
        setConfirmState({
          open: true,
          title: 'Arquivo Inválido',
          message: 'Por favor, selecione apenas arquivos de imagem.',
          onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
        });
        return;
      }

      // Validar tamanho (máximo 2MB)
      if (file.size > 2 * 1024 * 1024) {
        setConfirmState({
          open: true,
          title: 'Arquivo Muito Grande',
          message: 'O arquivo deve ter no máximo 2MB.',
          onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
        });
        return;
      }

      try {
        // Preview local
        const reader = new FileReader();
        reader.onloadend = () => {
          setLogoPreview(reader.result as string);
        };
        reader.readAsDataURL(file);

        // Upload para o Supabase Storage
        const uploadResult = await uploadLogo(file);
        
        // Atualizar configurações com a URL pública
        const newSettings = { ...settings, logoUrl: uploadResult.publicUrl || uploadResult.fullPath };
        setSettings(newSettings);

        // Salvar automaticamente
        await appSettingsService.setSetting('system_settings', newSettings);

        setConfirmState({
          open: true,
          title: 'Logo Atualizado',
          message: 'O logo foi enviado e salvo com sucesso!',
          onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
        });
      } catch (error) {
        console.error('Erro ao fazer upload do logo:', error);
        setConfirmState({
          open: true,
          title: 'Erro no Upload',
          message: 'Ocorreu um erro ao enviar o logo. Tente novamente.',
          onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
        });
      }
    }
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords({
      ...showPasswords,
      [field]: !showPasswords[field]
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, open: false }))}
        confirmLabel="OK"
        cancelLabel="Fechar"
      />
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
          <p className="text-gray-600">Gerencie as configurações gerais da plataforma</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveSettings}
            className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
          >
            <Save size={20} />
            Salvar Configurações
          </button>
          <button
            onClick={() => { signOut(); navigate('/'); }}
            className="flex items-center gap-2 border border-red-600 text-red-600 px-6 py-3 rounded-lg hover:bg-red-50 transition"
          >
            <LogOut size={20} />
            Sair
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-lg">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('general')}
              className={`px-6 py-3 font-medium text-sm border-b-2 transition ${
                activeTab === 'general'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Geral
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`px-6 py-3 font-medium text-sm border-b-2 transition ${
                activeTab === 'security'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Segurança
            </button>
            <button
              onClick={() => setActiveTab('appearance')}
              className={`px-6 py-3 font-medium text-sm border-b-2 transition ${
                activeTab === 'appearance'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Aparência
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Globe size={20} />
                  Configurações Gerais
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Site</label>
                    <input
                      type="text"
                      value={settings.siteName}
                      onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Idioma</label>
                    <select
                      value={settings.language}
                      onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    >
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="en-US">English (US)</option>
                      <option value="es-ES">Español</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Descrição do Site</label>
                  <textarea
                    value={settings.siteDescription}
                    onChange={(e) => setSettings({ ...settings, siteDescription: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Bell size={20} />
                  Notificações
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Notificações por Email</p>
                      <p className="text-sm text-gray-600">Receba notificações importantes por email</p>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, emailNotifications: !settings.emailNotifications })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.emailNotifications ? 'bg-purple-600' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Notificações Push</p>
                      <p className="text-sm text-gray-600">Receba notificações push no navegador</p>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, pushNotifications: !settings.pushNotifications })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.pushNotifications ? 'bg-purple-600' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.pushNotifications ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Database size={20} />
                  Backup e Manutenção
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Frequência de Backup</label>
                    <select
                      value={settings.backupFrequency}
                      onChange={(e) => setSettings({ ...settings, backupFrequency: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    >
                      <option value="daily">Diário</option>
                      <option value="weekly">Semanal</option>
                      <option value="monthly">Mensal</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Modo de Manutenção</p>
                      <p className="text-sm text-gray-600">Coloque o site em modo de manutenção</p>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        settings.maintenanceMode ? 'bg-red-600' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Shield size={20} />
                  Alterar Senha
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Senha Atual</label>
                    <div className="relative">
                      <input
                        type={showPasswords.current ? "text" : "password"}
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                        placeholder="Digite sua senha atual"
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('current')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.current ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Nova Senha</label>
                    <div className="relative">
                      <input
                        type={showPasswords.new ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                        placeholder="Digite sua nova senha"
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('new')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.new ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Confirmar Nova Senha</label>
                    <div className="relative">
                      <input
                        type={showPasswords.confirm ? "text" : "password"}
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                        placeholder="Confirme sua nova senha"
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('confirm')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords.confirm ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={handleChangePassword}
                    className="w-full bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
                  >
                    Alterar Senha
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Appearance Settings */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Palette size={20} />
                  Aparência
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tema</label>
                    <div className="grid grid-cols-3 gap-4">
                      <button
                        onClick={() => setSettings({ ...settings, theme: 'light' })}
                        className={`p-4 border-2 rounded-lg transition ${
                          settings.theme === 'light'
                            ? 'border-purple-600 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Sun size={24} className="mx-auto mb-2" />
                        <p className="text-sm font-medium">Claro</p>
                      </button>
                      <button
                        onClick={() => setSettings({ ...settings, theme: 'dark' })}
                        className={`p-4 border-2 rounded-lg transition ${
                          settings.theme === 'dark'
                            ? 'border-purple-600 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Moon size={24} className="mx-auto mb-2" />
                        <p className="text-sm font-medium">Escuro</p>
                      </button>
                      <button
                        onClick={() => setSettings({ ...settings, theme: 'auto' })}
                        className={`p-4 border-2 rounded-lg transition ${
                          settings.theme === 'auto'
                            ? 'border-purple-600 bg-purple-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Settings size={24} className="mx-auto mb-2" />
                        <p className="text-sm font-medium">Automático</p>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Upload size={20} />
                  Logo do Sistema
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                      {logoPreview || settings.logoUrl ? (
                        <img
                          src={logoPreview || settings.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Upload size={32} className="text-gray-400" />
                      )}
                    </div>
                    <div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                        id="logo-upload"
                      />
                      <label
                        htmlFor="logo-upload"
                        className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition cursor-pointer inline-flex items-center gap-2"
                      >
                        <Upload size={16} />
                        Upload Logo
                      </label>
                      <p className="text-sm text-gray-500 mt-2">
                        Formatos aceitos: PNG, JPG, GIF (máx. 2MB)
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};