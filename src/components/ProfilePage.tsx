import { useState, useEffect } from 'react';
import { Edit2, Save, Award, Star, MessageSquare, Trophy, Settings, Crown, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const ProfilePage = () => {
  const { user, profile, setProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Update local state when profile changes
  useEffect(() => {
    setDisplayName(profile?.display_name || '');
    setBio(profile?.bio || '');
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    setError('');
    
    try {
      // Atualizar perfil localmente
      const updatedProfileData = {
        ...profile,
        display_name: displayName,
        bio: bio,
        updated_at: new Date().toISOString(),
      };

      // Salvar no localStorage
      localStorage.setItem('whatspix_profile', JSON.stringify(updatedProfileData));
      
      // Atualizar o contexto
      setProfile(updatedProfileData);
      
      setIsEditing(false);
    } catch (error: any) {
      setError('Erro ao atualizar perfil. Tente novamente.');
      console.error('Error updating profile:', error.message);
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin' || (profile?.level ?? 0) >= 10;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className={`${isAdmin ? 'bg-gradient-to-r from-purple-600 to-indigo-600' : 'bg-gradient-to-r from-[#075e54] to-[#128c7e]'} h-32`}></div>
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-16 mb-4">
            <div className="relative">
              <div className={`w-32 h-32 ${isAdmin ? 'bg-gradient-to-br from-purple-600 to-indigo-600' : 'bg-gradient-to-br from-[#25d366] to-[#128c7e]'} rounded-full border-4 border-white flex items-center justify-center text-white font-bold text-5xl shadow-xl`}>
                {profile.display_name.charAt(0).toUpperCase()}
              </div>
              {isAdmin && (
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                  <Crown size={16} className="text-white" />
                </div>
              )}
            </div>
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              disabled={saving}
              className="bg-[#25d366] text-white px-6 py-2 rounded-lg hover:bg-[#1fbd59] transition flex items-center gap-2 shadow-lg"
            >
              {isEditing ? (
                <>
                  <Save size={18} />
                  {saving ? 'Salvando...' : 'Salvar'}
                </>
              ) : (
                <>
                  <Edit2 size={18} />
                  Editar Perfil
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome de Exibição
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#25d366] focus:border-transparent outline-none resize-none"
                  placeholder="Conte um pouco sobre você..."
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h2 className="text-2xl font-bold text-gray-900">{profile.display_name}</h2>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                    <Shield size={12} />
                    ADMIN
                  </span>
                )}
              </div>
              <p className="text-gray-600">@{profile.username}</p>
              {profile.bio && (
                <p className="mt-3 text-gray-700">{profile.bio}</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Star className="text-yellow-500" size={20} />
              Reputação
            </h3>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-[#25d366]">{profile.reputation_points}</p>
            <p className="text-gray-600 text-sm mt-1">pontos</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Trophy className="text-purple-500" size={20} />
              Nível
            </h3>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-[#128c7e]">{profile.level}</p>
            <p className="text-gray-600 text-sm mt-1">level</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Award className="text-orange-500" size={20} />
              Badges
            </h3>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-[#075e54]">{isAdmin ? '∞' : '0'}</p>
            <p className="text-gray-600 text-sm mt-1">conquistadas</p>
          </div>
        </div>
      </div>

      {/* Badges Especiais para Admin */}
      {isAdmin && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Crown size={20} />
            Badges de Administrador
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { name: 'Super Admin', icon: '👑', unlocked: true },
              { name: 'Criador', icon: '🎨', unlocked: true },
              { name: 'Mentor', icon: '🎓', unlocked: true },
              { name: 'Líder', icon: '🌟', unlocked: true },
              { name: 'Inovador', icon: '💡', unlocked: true },
              { name: 'Estrategista', icon: '🎯', unlocked: true },
              { name: 'Comunidade', icon: '🤝', unlocked: true },
              { name: 'Sucesso', icon: '🚀', unlocked: true }
            ].map((badge, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 text-center transition ${
                  badge.unlocked
                    ? 'bg-purple-50 border-purple-500'
                    : 'bg-gray-50 border-gray-200 opacity-50'
                }`}
              >
                <div className="text-3xl mb-2">{badge.icon}</div>
                <p className="text-sm font-medium text-gray-900">{badge.name}</p>
                {badge.unlocked && (
                  <p className="text-xs text-purple-600 mt-1">Desbloqueado</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badges para Usuário Comum */}
      {!isAdmin && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Award size={20} />
            Suas Conquistas
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['Novato', 'Participativo', 'Influenciador', 'Especialista', 'Mestre', 'Criador', 'Professor', 'Mentor'].map((badge, index) => (
              <div
                key={badge}
                className={`p-4 rounded-lg border-2 text-center transition ${
                  index === 0
                    ? 'bg-[#25d366]/10 border-[#25d366]'
                    : 'bg-gray-50 border-gray-200 opacity-50'
                }`}
              >
                <div className="text-3xl mb-2">
                  {index === 0 ? '🎖️' : '🔒'}
                </div>
                <p className="text-sm font-medium text-gray-900">{badge}</p>
                {index === 0 && (
                  <p className="text-xs text-gray-600 mt-1">Conquistada!</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <MessageSquare size={20} />
          Atividade Recente
        </h3>
        <div className="text-center py-8 text-gray-500">
          <MessageSquare size={48} className="mx-auto mb-3 opacity-50" />
          <p>Nenhuma atividade recente ainda.</p>
          <p className="text-sm mt-2">Participe das discussões para aparecer aqui!</p>
        </div>
      </div>
    </div>
  );
};