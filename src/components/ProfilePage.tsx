import { useState, useEffect } from 'react';
import { Edit2, Save, Star, Trophy, Clock, Tag, BookOpen, BookmarkPlus, BookmarkMinus, Crown } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { offerService, type Offer } from '../services/offerService';
import { studentOffersService } from '../services/supabaseService';
import { favoritesService, type SavedItem } from '../services/favoritesService';
import { getBookmarks, removeBookmark, type Bookmark } from '../services/learningService';
import { loadSharedCourses, type SharedCourse } from '../services/dataService';

export const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, profile, setProfile, signOut } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Removido: abas internas (Salvos e Sair migrados para Sidebar)

  // Dados das novas seções
  const [studentOffers, setStudentOffers] = useState<Array<{ offer: Offer; status?: string }>>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [courses, setCourses] = useState<SharedCourse[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterType, setFilterType] = useState<'all' | 'lessons' | 'offers' | 'modules'>('all');

  // Update local state when profile changes
  useEffect(() => {
    setDisplayName(profile?.display_name || '');
    setBio(profile?.bio || '');
  }, [profile]);

  // Carregar dados para Ofertas do Aluno, Aulas e Salvos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cs = await loadSharedCourses();
        if (mounted) setCourses(cs);
      } catch {}

      try {
        const bms = await getBookmarks();
        if (mounted) setBookmarks(bms);
      } catch {}

      try {
        const items = await favoritesService.getAll();
        if (mounted) setSavedItems(items);
      } catch {}

      try {
        const assignments = user ? await studentOffersService.getAssignmentsForUser(user.id) : [];
        const allOffers = await offerService.loadOffers();
        const mapped = (assignments || []).map((row: any) => {
          const off = allOffers.find((o) => o.id === row.offer_id);
          return off ? { offer: off, status: row.status } : null;
        }).filter(Boolean) as Array<{ offer: Offer; status?: string }>;
        if (mounted) setStudentOffers(mapped);
      } catch (e) {
        try {
          const allOffers = await offerService.loadOffers();
          const mapped = allOffers.filter((o) => o.status === 'active').map((o) => ({ offer: o, status: 'active' }));
          if (mounted) setStudentOffers(mapped);
        } catch {}
      }
    })();

    const onSaved = async () => {
      try {
        const items = await favoritesService.getAll();
        setSavedItems(items);
      } catch {}
    };
    const onBookmarks = async () => {
      try {
        const bms = await getBookmarks();
        setBookmarks(bms);
      } catch {}
    };
    window.addEventListener('savedItemsUpdated', onSaved as EventListener);
    window.addEventListener('bookmarksUpdated', onBookmarks as EventListener);
    return () => {
      mounted = false;
      window.removeEventListener('savedItemsUpdated', onSaved as EventListener);
      window.removeEventListener('bookmarksUpdated', onBookmarks as EventListener);
    };
  }, [user?.id]);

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
  const memberSince = new Date(profile.created_at || new Date().toISOString());
  const diffMs = Date.now() - memberSince.getTime();
  const diffMonths = Math.floor(diffMs / (30 * 24 * 60 * 60 * 1000));
  const memberLabel = diffMonths >= 12
    ? `${Math.floor(diffMonths / 12)} ano(s) na comunidade`
    : `${diffMonths} mês(es) na comunidade`;

  const toggleOfferSaved = async (offerId: string) => {
    try {
      const isSaved = savedItems.some((i) => i.type === 'offer' && (i as any).offerId === offerId);
      if (isSaved) {
        await favoritesService.removeOffer(offerId);
      } else {
        await favoritesService.addOffer(offerId);
      }
      const items = await favoritesService.getAll();
      setSavedItems(items);
    } catch {}
  };

  const toggleLessonSaved = async (courseId: string, lessonId: string) => {
    try {
      const isSaved = savedItems.some((i) => i.type === 'lesson' && (i as any).courseId === courseId && (i as any).lessonId === lessonId);
      if (isSaved) {
        await favoritesService.removeLesson(courseId, lessonId);
      } else {
        await favoritesService.addLesson(courseId, lessonId);
      }
      const items = await favoritesService.getAll();
      setSavedItems(items);
    } catch {}
  };

  const toggleModuleSaved = async (courseId: string, moduleId: number) => {
    try {
      const isSaved = savedItems.some((i) => i.type === 'module' && (i as any).courseId === courseId && (i as any).moduleId === moduleId);
      if (isSaved) {
        await favoritesService.removeModule(courseId, moduleId);
      } else {
        await favoritesService.addModule(courseId, moduleId);
      }
      const items = await favoritesService.getAll();
      setSavedItems(items);
    } catch {}
  };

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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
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

        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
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

        <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Clock className="text-blue-600" size={20} />
              Tempo na comunidade
            </h3>
          </div>
          <div className="text-center">
            <p className="text-4xl font-bold text-[#075e54]">{memberSince.toLocaleDateString('pt-BR')}</p>
            <p className="text-gray-600 text-sm mt-1">Membro desde</p>
            <p className="text-sm text-gray-500 mt-1">{memberLabel}</p>
          </div>
        </div>
      </div>

      {/* Seções principais da visão geral */}
        <div className="space-y-4 md:space-y-6">
          {/* Ofertas do Aluno */}
          <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Tag size={20} />
              Ofertas do Aluno
            </h3>
            {studentOffers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Tag size={40} className="mx-auto opacity-50" />
                <p>Nenhuma oferta ativa no momento.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {studentOffers.map(({ offer, status }) => (
                  <div
                    key={offer.id}
                    className="bg-white/95 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:ring-1 hover:ring-[#25d366]/20 transition p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Tag size={18} className="text-[#25d366]" />
                          <h4 className="text-sm font-semibold text-gray-900">
                            {offer.title || (offer as any).name || 'Oferta'}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#25d366]/10 text-[#075e54]">
                            {(offer as any).category || 'Premium'}
                          </span>
                          <span className="text-xs text-gray-600">Status: {status || (offer as any).status || 'ativo'}</span>
                        </div>
                        {(offer as any).price && (
                          <p className="text-xs text-gray-600">Preço: {(offer as any).price}</p>
                        )}
                      </div>
                      <button
                        className="p-2 rounded-md hover:bg-gray-50"
                        onClick={() => toggleOfferSaved(offer.id)}
                        title={savedItems.some((i) => i.type === 'offer' && (i as any).offerId === offer.id) ? 'Remover dos salvos' : 'Salvar oferta'}
                      >
                        {savedItems.some((i) => i.type === 'offer' && (i as any).offerId === offer.id) ? (
                          <BookmarkMinus size={18} className="text-red-500" />
                        ) : (
                          <BookmarkPlus size={18} className="text-[#25d366]" />
                        )}
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <Link to="/offers" className="text-xs text-[#128c7e] font-medium hover:underline">Ver na Loja</Link>
                      {(offer as any).botLink && (
                        <code className="text-[10px] bg-gray-50 px-2 py-1 rounded text-gray-700 max-w-[60%] truncate">
                          {(offer as any).botLink}
                        </code>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Aulas */}
          <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <BookOpen size={20} />
              Aulas
            </h3>
            {bookmarks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BookOpen size={40} className="mx-auto opacity-50" />
                <p>Você ainda não iniciou aulas.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookmarks.map((bm) => {
                  const course = courses.find((c) => c.id === bm.courseId);
                  const module = course?.modules?.find((m) => m.lessons?.some((l: any) => l.id.toString() === bm.lessonId));
                  const lesson = module?.lessons?.find((l: any) => l.id.toString() === bm.lessonId);
                  const link = `/membros/curso/${bm.courseId}/modulo/${module?.id ?? 1}`;
                  return (
                    <div key={bm.id} className="border rounded-lg p-4 flex items-center justify-between hover:bg-gray-50 transition">
                      <div>
                        <h4 className="font-semibold text-gray-900">{lesson?.title || 'Aula'}</h4>
                        <p className="text-sm text-gray-600">{course?.title || 'Curso'}</p>
                        <p className="text-xs text-gray-500">Início: {new Date(bm.timestamp).toLocaleDateString('pt-BR')}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Link to={link} className="text-[#128c7e] hover:underline text-sm">Continuar</Link>
                        <button
                          className="p-2 rounded-md hover:bg-gray-100"
                          onClick={() => toggleLessonSaved(bm.courseId, bm.lessonId)}
                          title={favoritesService.isLessonSaved(bm.courseId, bm.lessonId) ? 'Remover dos salvos' : 'Salvar aula'}
                        >
                          {favoritesService.isLessonSaved(bm.courseId, bm.lessonId) ? <BookmarkMinus size={20} className="text-red-500" /> : <BookmarkPlus size={20} className="text-[#25d366]" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
    </div>
  );
};