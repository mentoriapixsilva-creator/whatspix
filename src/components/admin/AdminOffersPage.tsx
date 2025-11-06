import { useState, useEffect } from 'react';
import { Tag, Plus, Edit, Trash2, Search, Filter, Copy, ExternalLink, X, Check, UserPlus, UserMinus } from 'lucide-react';
import { offerService, Offer } from '../../services/offerService';
import { studentOfferService, type AssignmentMap } from '../../services/studentOfferService';
import { offersService, studentOffersService, profilesService } from '../../services/supabaseService';
import ConfirmModal from '../ConfirmModal';
import { type Student } from '../../services/studentService';

// Agrupamento de categorias para melhor organização no formulário
const CATEGORY_GROUPS: { label: string; items: string[] }[] = [
  {
    label: 'Educação e Desenvolvimento',
    items: ['Educação', 'Idiomas', 'Inglês', 'Concursos', 'Vestibular', 'Carreira', 'Produtividade', 'Desenvolvimento Pessoal', 'Relacionamentos', 'PNL', 'Coaching']
  },
  {
    label: 'Hobbies e Lifestyle',
    items: ['Pets', 'Artesanato', 'Fotografia', 'Vídeo', 'Música', 'Games']
  },
  {
    label: 'Tecnologia',
    items: ['Tecnologia', 'Programação', 'Inteligência Artificial']
  },
  {
    label: 'Espiritualidade',
    items: ['Espiritualidade', 'Astrologia', 'Tarot']
  },
  {
    label: 'Receitas e Culinária',
    items: ['Receitas', 'Gastronomia', 'Doces e Confeitaria', 'Bolos e Tortas', 'Culinária Fit']
  },
  {
    label: 'Digitais',
    items: ['Marketing Digital', 'Funis de Vendas', 'Lançamento', 'Tráfego Pago', 'Social Media', 'Copywriting', 'SEO', 'E-commerce', 'Dropshipping', 'Infoprodutos', 'Afiliados']
  }
];

const ALL_CATEGORIES: string[] = CATEGORY_GROUPS.flatMap(g => g.items);
const OTHER_OPTION = 'Outro…';

// Tipos movidos para serviço; mantendo compatibilidade

export const AdminOffersPage = () => {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });
  const [assignments, setAssignments] = useState<AssignmentMap>({});
  const [students, setStudents] = useState<Student[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Educação',
    botLink: '',
    showTestButton: true,
    testLink: 'https://app.botprooficial.com.br/'
  });
  const [categoryIsOther, setCategoryIsOther] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [offerToAssign, setOfferToAssign] = useState<Offer | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  useEffect(() => {
    const loadAsync = async () => {
      setLoading(true);
      try {
        // Ofertas do Supabase
        const rows = await offersService.getAll();
        const mapped: Offer[] = (rows || []).map((r: any) => ({
          id: r.id,
          name: r.title || r.name,
          description: r.description || '',
          category: r.category || 'Geral',
          botLink: r.bot_link || 'https://wa.me/',
          conversionRate: r.conversion_rate || '0%',
          status: r.active === false ? 'inactive' : 'active',
          createdAt: (r.created_at || new Date().toISOString()).split('T')[0],
          showTestButton: r.show_test_button ?? true,
          testLink: r.test_link ?? 'https://app.botprooficial.com.br/',
          _supabaseId: r.id,
        }));
        // Excluir ofertas com categoria 'Loja' de toda a aba Ofertas
        setOffers(mapped.filter(o => (o.category || '').toLowerCase() !== 'loja'));

        // Atribuições do Supabase -> Map
        const assignRows = await studentOffersService.getAssignments();
        const map: AssignmentMap = {};
        (assignRows || []).forEach((row: any) => {
          const sid = row.user_id;
          map[sid] = map[sid] || [];
          map[sid].push(row.offer_id);
        });
        setAssignments(map);

        // Carregar estudantes via Supabase (profiles)
        const profs = await profilesService.getAll();
        const mappedStudents: Student[] = (profs || []).map((p: any) => ({
          id: p.id,
          name: p.display_name || p.full_name || p.username || (p.email ? p.email.split('@')[0] : 'Usuário'),
          email: p.email || p.username || '',
          phone: p.phone || '',
          status: (p.status || 'active') as 'active'|'inactive'|'suspended',
          courses: 0,
          progress: 0,
          joinedAt: (p.created_at || new Date().toISOString()).split('T')[0],
          passwordHash: '',
        }));
        setStudents(mappedStudents);
      } catch (e) {
        console.warn('Falha ao carregar dados do Supabase:', e);
        setOffers([]);
        setAssignments({});
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };
    loadAsync();

    const onAssignments = async () => {
      try {
        const assignRows = await studentOffersService.getAssignments();
        const map: AssignmentMap = {};
        (assignRows || []).forEach((row: any) => {
          const sid = row.user_id;
          map[sid] = map[sid] || [];
          map[sid].push(row.offer_id);
        });
        setAssignments(map);
      } catch (error) {
        console.error('Erro ao recarregar atribuições:', error);
      }
    };
    window.addEventListener('assignmentsUpdated', onAssignments as EventListener);
    
    const onStudents = async () => {
      try {
        const profs = await profilesService.getAll();
        const mappedStudents: Student[] = (profs || []).map((p: any) => ({
          id: p.id,
          name: p.display_name || p.full_name || p.username || (p.email ? p.email.split('@')[0] : 'Usuário'),
          email: p.email || p.username || '',
          phone: p.phone || '',
          status: (p.status || 'active') as 'active'|'inactive'|'suspended',
          courses: 0,
          progress: 0,
          joinedAt: (p.created_at || new Date().toISOString()).split('T')[0],
          passwordHash: '',
        }));
        setStudents(mappedStudents);
      } catch (error) {
        console.error('Erro ao recarregar estudantes:', error);
      }
    };
    window.addEventListener('studentsUpdated', onStudents as EventListener);
    return () => {
      window.removeEventListener('assignmentsUpdated', onAssignments as EventListener);
      window.removeEventListener('studentsUpdated', onStudents as EventListener);
    };
  }, []);

  const filteredOffers = offers
    .filter(offer => (offer.category || '').toLowerCase() !== 'loja')
    .filter(offer =>
      offer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (offer.category || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const openAssignModal = (offer: Offer) => {
    setOfferToAssign(offer);
    setShowAssignModal(true);
    setSelectedStudentId(null);
    setStudentSearch('');
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setOfferToAssign(null);
    setSelectedStudentId(null);
    setStudentSearch('');
  };

  const handleAssignToStudent = async () => {
    if (!offerToAssign || !selectedStudentId) return;
    try {
      await studentOfferService.addAssignment(selectedStudentId, offerToAssign.id, 'admin');
      
      // Recarregar atribuições
      const assignRows = await studentOffersService.getAssignments();
      const map: AssignmentMap = {};
      (assignRows || []).forEach((row: any) => {
        const sid = row.user_id;
        map[sid] = map[sid] || [];
        map[sid].push(row.offer_id);
      });
      setAssignments(map);
      
      closeAssignModal();
    } catch (error) {
      console.error('Erro ao atribuir oferta:', error);
    }
  };

  const handleRemoveAssignmentFromStudent = async () => {
    if (!offerToAssign || !selectedStudentId) return;
    try {
      await studentOfferService.removeAssignment(selectedStudentId, offerToAssign.id, 'admin');
      
      // Recarregar atribuições
      const assignRows = await studentOffersService.getAssignments();
      const map: AssignmentMap = {};
      (assignRows || []).forEach((row: any) => {
        const sid = row.user_id;
        map[sid] = map[sid] || [];
        map[sid].push(row.offer_id);
      });
      setAssignments(map);
      
      closeAssignModal();
    } catch (error) {
      console.error('Erro ao remover atribuição:', error);
    }
  };

  const handleCreateOffer = async () => {
    if (!formData.name || !formData.botLink) return;
    const newOffer = await offerService.addOffer({
      name: formData.name,
      description: formData.description,
      category: formData.category,
      botLink: formData.botLink,
      showTestButton: formData.showTestButton,
      testLink: formData.testLink,
    });
    setOffers([...offers, newOffer]);
    setShowCreateModal(false);
    setFormData({ name: '', description: '', category: 'Educação', botLink: '', showTestButton: true, testLink: 'https://app.botprooficial.com.br/' });
    setCategoryIsOther(false);
    // Não exibir modal de confirmação após criação; oferta já está listada
  };

  const handleEditOffer = async () => {
    if (!selectedOffer || !formData.name || !formData.botLink) return;
    const updated = await offerService.updateOffer(selectedOffer.id, {
      name: formData.name,
      description: formData.description,
      category: formData.category,
      botLink: formData.botLink,
      showTestButton: formData.showTestButton,
      testLink: formData.testLink,
    });
    const updatedOffers = offers.map(o => (o.id === selectedOffer.id && updated) ? updated : o);
    setOffers(updatedOffers);
    setShowEditModal(false);
    setSelectedOffer(null);
    setFormData({ name: '', description: '', category: 'Educação', botLink: '', showTestButton: true, testLink: 'https://app.botprooficial.com.br/' });
    setCategoryIsOther(false);
    setConfirmState({
      open: true,
      title: 'Oferta atualizada',
      message: 'As alterações foram salvas com sucesso.',
      onConfirm: () => setConfirmState(prev => ({ ...prev, open: false }))
    });
  };

  const handleDeleteOffer = (offerId: string) => {
    setConfirmState({
      open: true,
      title: 'Excluir Oferta',
      message: 'Tem certeza que deseja excluir esta oferta?',
      onConfirm: async () => {
        setConfirmState({ ...confirmState, open: false });
        await offerService.deleteOffer(offerId);
        setOffers(offers.filter(offer => offer.id !== offerId));
      }
    });
  };

  const handleCopyLink = async (offerId: string, botLink: string) => {
    try {
      await navigator.clipboard.writeText(botLink);
      setCopiedId(offerId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Erro ao copiar link:', error);
    }
  };

  const openEditModal = (offer: Offer) => {
    setSelectedOffer(offer);
    setFormData({
      name: offer.name,
      description: offer.description,
      category: offer.category,
      botLink: offer.botLink,
      showTestButton: offer.showTestButton ?? true,
      testLink: offer.testLink ?? 'https://app.botprooficial.com.br/'
    });
    setCategoryIsOther(!ALL_CATEGORIES.includes(offer.category));
    setShowEditModal(true);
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Ofertas</h1>
          <p className="text-gray-600">Crie e gerencie os funis de ofertas para o bot</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus size={20} />
          Nova Oferta
        </button>
      </div>

      {/* Stats (compact premium) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-blue-600" size={22} />
          </div>
          <h3 className="text-xl font-bold text-gray-900">{offers.length}</h3>
          <p className="text-gray-600 text-xs">Total de Ofertas</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-green-600" size={22} />
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            {offers.filter(o => o.status === 'active').length}
          </h3>
          <p className="text-gray-600 text-xs">Ofertas Ativas</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-purple-600" size={22} />
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            {Object.values(assignments).reduce((acc, list) => acc + (list?.length || 0), 0)}
          </h3>
          <p className="text-gray-600 text-xs">Alunos com Acesso</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Tag className="text-orange-600" size={22} />
          </div>
          <h3 className="text-xl font-bold text-gray-900">0</h3>
          <p className="text-gray-600 text-xs">Cliques no Mês</p>
        </div>
      </div>

      {/* Filters (compact premium) */}
      <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar ofertas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
            <Filter size={20} />
            Filtros
          </button>
        </div>
      </div>

      {/* Offers Table */}
      <div className="bg-white/95 rounded-2xl border border-gray-100 shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Oferta</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Categoria</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Alunos com acesso</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Link do Bot</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Data</th>
                <th className="text-left py-3 px-5 text-xs font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredOffers.map((offer) => (
                <tr key={offer.id} className="hover:bg-gray-50/60">
                  <td className="py-3 px-5">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{offer.name}</p>
                      <p className="text-xs text-gray-600 line-clamp-2">{offer.description}</p>
                    </div>
                  </td>
                  <td className="py-3 px-5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#25d366]/10 text-[#075e54]">
                      {offer.category}
                    </span>
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">
                        {Object.values(assignments).filter(list => list?.includes(offer.id)).length}
                      </span>
                      <span className="text-xs text-gray-600">alunos</span>
                    </div>
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <code className="text-[10px] bg-gray-50 px-2 py-1 rounded text-gray-700 max-w-xs truncate">
                        {offer.botLink}
                      </code>
                      <button
                        onClick={() => handleCopyLink(offer.id, offer.botLink)}
                        className="text-purple-600 hover:text-purple-800"
                        title="Copiar link"
                      >
                        {copiedId === offer.id ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-5">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      offer.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {offer.status === 'active' ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-xs text-gray-700">
                    {new Date(offer.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(offer)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Editar"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteOffer(offer.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        onClick={() => openAssignModal(offer)}
                        className="inline-flex items-center gap-1 text-green-600 hover:text-green-800 px-2 py-1 rounded"
                        title="Atribuir a aluno"
                      >
                        <UserPlus size={16} />
                        <span className="text-xs">Atribuir</span>
                      </button>
                      {offer.showTestButton !== false && (offer.testLink ?? '').trim() && (
                        <a
                          href={offer.testLink || 'https://app.botprooficial.com.br/' }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-600 hover:text-purple-800"
                          title="Testar"
                        >
                          <ExternalLink size={16} />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredOffers.length === 0 && (
          <div className="text-center py-12">
            <Tag size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Nenhuma oferta encontrada</p>
          </div>
        )}
      </div>

      {/* Create Offer Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-xl md:max-w-2xl mx-auto my-8 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Nova Oferta</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Funil</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: Funil de Vendas Completo"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição (opcional)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição do funil"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
                <select
                  value={categoryIsOther ? OTHER_OPTION : formData.category}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === OTHER_OPTION) {
                      setCategoryIsOther(true);
                      setFormData({ ...formData, category: '' });
                    } else {
                      setCategoryIsOther(false);
                      setFormData({ ...formData, category: val });
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  {CATEGORY_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={OTHER_OPTION}>{OTHER_OPTION}</option>
                </select>
                {categoryIsOther && (
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="Digite a categoria"
                    className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Link do Funil</label>
                <textarea
                  value={formData.botLink}
                  onChange={(e) => setFormData({ ...formData, botLink: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: 6fe196a6-40e7-4fba-bcb6-db474b6f1958"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Informe o identificador do funil (não precisa ser uma URL)
                </p>
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Botão "Testar Funil"</label>
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formData.showTestButton}
                      onChange={(e) => setFormData({ ...formData, showTestButton: e.target.checked })}
                    />
                    Mostrar botão "Testar Funil" na página de Ofertas
                  </label>
                  <input
                    type="url"
                    value={formData.testLink}
                    onChange={(e) => setFormData({ ...formData, testLink: e.target.value })}
                    disabled={!formData.showTestButton}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    placeholder="https://app.botprooficial.com.br/"
                  />
                  <p className="text-xs text-gray-500">Link padrão: https://app.botprooficial.com.br/</p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateOffer}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Criar Oferta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ ...confirmState, open: false })}
        confirmLabel="OK"
        cancelLabel="Cancel"
      />

      {/* Edit Offer Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-xl md:max-w-2xl mx-auto my-8 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Editar Oferta</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome do Funil</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: Funil de Vendas Completo"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Descrição (opcional)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Descrição do funil"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
                <select
                  value={categoryIsOther ? OTHER_OPTION : formData.category}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === OTHER_OPTION) {
                      setCategoryIsOther(true);
                      setFormData({ ...formData, category: '' });
                    } else {
                      setCategoryIsOther(false);
                      setFormData({ ...formData, category: val });
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  {CATEGORY_GROUPS.map(group => (
                    <optgroup key={group.label} label={group.label}>
                      {group.items.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </optgroup>
                  ))}
                  <option value={OTHER_OPTION}>{OTHER_OPTION}</option>
                </select>
                {categoryIsOther && (
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="Digite a categoria"
                    className="mt-2 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Link do Funil</label>
                <textarea
                  value={formData.botLink}
                  onChange={(e) => setFormData({ ...formData, botLink: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Ex: 6fe196a6-40e7-4fba-bcb6-db474b6f1958"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Informe o identificador do funil (não precisa ser uma URL)
                </p>
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Botão "Testar Funil"</label>
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formData.showTestButton}
                      onChange={(e) => setFormData({ ...formData, showTestButton: e.target.checked })}
                    />
                    Mostrar botão "Testar Funil" na página de Ofertas
                  </label>
                  <input
                    type="url"
                    value={formData.testLink}
                    onChange={(e) => setFormData({ ...formData, testLink: e.target.value })}
                    disabled={!formData.showTestButton}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                    placeholder="https://app.botprooficial.com.br/"
                  />
                  <p className="text-xs text-gray-500">Link padrão: https://app.botprooficial.com.br/</p>
                </div>
              </div>
              {/* Gerenciar acesso de alunos */}
              {selectedOffer && (
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="text-sm text-gray-700">
                    Gerenciar acesso de alunos para esta oferta.
                  </div>
                  <button
                    onClick={() => openAssignModal(selectedOffer)}
                    className="inline-flex items-center gap-2 bg-green-600 text-white px-3 py-2 rounded-lg hover:bg-green-700"
                  >
                    <UserPlus size={16} /> Atribuir a aluno
                  </button>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleEditOffer}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Assign Offer to Student Modal */}
      {showAssignModal && offerToAssign && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 overflow-y-auto p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-xl md:max-w-2xl mx-auto my-8 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Atribuir Oferta</h3>
              <button onClick={closeAssignModal} className="text-gray-500 hover:text-gray-700"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-600 mb-4">Oferta selecionada: <span className="font-medium text-gray-900">{offerToAssign.name}</span></p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Buscar aluno</label>
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Digite nome ou e-mail"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 mb-6">
              {filteredStudents.length === 0 && (
                <p className="text-sm text-gray-500">Nenhum aluno encontrado.</p>
              )}
              {filteredStudents.map(s => {
                const hasAccess = (assignments[s.id] || []).includes(offerToAssign.id);
                return (
                  <label key={s.id} className="flex items-center justify-between p-2 border rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{s.name}</p>
                      <p className="text-xs text-gray-600">{s.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {hasAccess && <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800">já atribuído</span>}
                      <input
                        type="radio"
                        name="selectedStudent"
                        checked={selectedStudentId === s.id}
                        onChange={() => setSelectedStudentId(s.id)}
                      />
                    </div>
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-3">
              {(() => {
                const selectedHasAccess = !!(selectedStudentId && assignments[selectedStudentId]?.includes(offerToAssign.id));
                return (
                  <>
                  <button
                    onClick={handleRemoveAssignmentFromStudent}
                    disabled={!selectedStudentId || !selectedHasAccess}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                  <UserMinus size={16} /> Remover atribuição
                  </button>
                  <button
                    onClick={handleAssignToStudent}
                    disabled={!selectedStudentId || selectedHasAccess}
                    className="inline-flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition disabled:opacity-50"
                  >
                  <UserPlus size={16} /> Atribuir
                  </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};