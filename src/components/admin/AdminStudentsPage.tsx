import { useState, useEffect } from 'react';
import { Users, Search, Filter, MoreVertical, Mail, Phone, Calendar, Plus, Edit, Trash2, X, Check } from 'lucide-react';
import { type Student } from '../../services/studentService';
import { offerService, type Offer } from '../../services/offerService';
import { studentOfferService, type AssignmentMap } from '../../services/studentOfferService';
import { useAuth } from '../../contexts/AuthContext';
import { auditService } from '../../services/auditService';
import { logger } from '../../services/logger';
import ConfirmModal from '../ConfirmModal';
import { offersService, studentOffersService, profilesService } from '../../services/supabaseService';
import { supabase } from '../../lib/supabase';

export const AdminStudentsPage = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    status: 'active' as 'active' | 'inactive' | 'suspended',
    password: '',
    offerIds: [] as string[]
  });
  const [offers, setOffers] = useState<Offer[]>([]);
  const [assignments, setAssignments] = useState<AssignmentMap>({});
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ open: boolean; title: string; message: string; onConfirm: () => void }>({ open: false, title: '', message: '', onConfirm: () => {} });
  const [syncNotice, setSyncNotice] = useState<string>('');

  useEffect(() => {
    const loadAsync = async () => {
      setLoading(true);
      try {
        // Carregar alunos via Supabase (profiles)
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

        // ofertas do Supabase com fallback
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
        setOffers(mapped);

        // atribuições do Supabase com fallback
        const assignRows = await studentOffersService.getAssignments();
        const map: AssignmentMap = {};
        (assignRows || []).forEach((row: any) => {
          const sid = row.user_id;
          map[sid] = map[sid] || [];
          map[sid].push(row.offer_id);
        });
        setAssignments(map);
      } catch (e) {
        console.warn('Falha ao carregar dados do Supabase:', e);
        setStudents([]);
        setOffers([] as Offer[]);
        setAssignments({});
      } finally {
        setLoading(false);
      }
    };
    loadAsync();
    const onAssignments = () => setAssignments(studentOfferService.loadAssignments());
    const onStudents = () => {
      setStudents(studentService.loadStudents());
      setSyncNotice('Alterações enviadas; sincronização com Supabase em segundo plano.');
      setTimeout(() => setSyncNotice(''), 3000);
    };
    window.addEventListener('assignmentsUpdated', onAssignments as EventListener);
    window.addEventListener('studentsUpdated', onStudents as EventListener);
    return () => {
      window.removeEventListener('assignmentsUpdated', onAssignments as EventListener);
      window.removeEventListener('studentsUpdated', onStudents as EventListener);
    };
  }, []);

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePassword = (password: string) => (
    typeof password === 'string' && password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)
  );

  const handleCreateStudent = async () => {
    setCreateError(null);
    setCreateSuccess(null);
    if (!formData.name || !formData.email || !formData.password) {
      setCreateError('Preencha nome, email e senha.');
      logger.log('warn', 'admin.createStudent', 'Form incompleto', { formData });
      return;
    }
    if (!validateEmail(formData.email)) {
      setCreateError('Email inválido.');
      logger.log('warn', 'admin.createStudent', 'Email inválido', { email: formData.email });
      return;
    }
    if (!validatePassword(formData.password)) {
      setCreateError('Senha deve ter 8+ caracteres, maiúscula, minúscula, número e símbolo.');
      logger.log('warn', 'admin.createStudent', 'Senha fraca', { passwordLen: formData.password.length });
      return;
    }

    try {
      setCreating(true);
      const useMock = String(import.meta.env.VITE_USE_MOCK_SERVER || '').toLowerCase() === 'true';
      const mockUrl = (import.meta.env.VITE_MOCK_SERVER_URL as string) || 'http://localhost:4000';
      let newUserId: string | undefined;

      if (useMock) {
        try {
          const resp = await fetch(`${mockUrl}/api/admin/create-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: formData.email,
              password: formData.password,
              name: formData.name,
              phone: formData.phone,
              actorId: user?.id || 'admin',
            }),
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({ error: 'Falha na API mock' }));
            throw new Error(err?.error || `Mock server error: ${resp.status}`);
          }
          const createdMock = await resp.json();
          newUserId = createdMock?.id;
        } catch (mockErr: any) {
          logger.log('warn', 'admin.createStudent', 'Falha ao usar mock, tentando Edge', { message: mockErr?.message });
        }
      }

      if (!newUserId) {
        // Produção: chamar diretamente a URL da Edge Function para capturar o corpo de erro
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
        const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'apikey': anonKey,
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        try {
          const resp = await fetch(`${supabaseUrl}/functions/v1/create-student`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              email: formData.email,
              password: formData.password,
              name: formData.name,
              phone: formData.phone,
              actorId: user?.id || null,
            }),
          });
          const payload = await resp.json().catch(() => ({} as any));
          if (!resp.ok) {
            const msg = payload?.error || `Falha na Edge (${resp.status})`;
            auditService.log('admin_create_student_error', { userId: user?.id, notes: msg });
            logger.log('error', 'admin.createStudent', 'Falha na criação via Edge', { error: msg, status: resp.status });
            setCreateError(msg);
            return;
          }
          newUserId = payload?.id;
        } catch (edgeError: any) {
          const msg = edgeError?.message || 'Falha ao chamar Edge Function';
          auditService.log('admin_create_student_error', { userId: user?.id, notes: msg });
          logger.log('error', 'admin.createStudent', 'Exceção ao chamar Edge', { error: msg });
          setCreateError(msg);
          return;
        }
      }

      if (!newUserId) {
        setCreateError('Falha ao criar aluno (ID não retornado)');
        return;
      }
      auditService.log('admin_create_student', { userId: user?.id, notes: `Aluno ${formData.email} criado` });
      logger.log('info', 'admin.createStudent', 'Aluno criado com sucesso', { userId: newUserId });
      setCreateSuccess('Aluno criado com sucesso!');

      // Atribuir ofertas se selecionadas
      if (formData.offerIds.length > 0) {
        await studentOfferService.setAssignments(newUserId, formData.offerIds, user?.id || 'admin');
        const assignRows = await studentOffersService.getAssignments();
        const map: AssignmentMap = {};
        (assignRows || []).forEach((row: any) => {
          const sid = row.user_id;
          map[sid] = map[sid] || [];
          map[sid].push(row.offer_id);
        });
        setAssignments(map);
      }

      // Recarregar lista de estudantes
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

      setTimeout(() => {
        setShowCreateModal(false);
        setFormData({ name: '', email: '', phone: '', status: 'active', password: '', offerIds: [] });
        setCreateSuccess(null);
      }, 800);
    } catch (err: any) {
      auditService.log('admin_create_student_error', { userId: user?.id, notes: err?.message });
      logger.log('error', 'admin.createStudent', 'Exceção na criação', { message: err?.message, stack: err?.stack });
      setCreateError(err?.message || 'Erro inesperado.');
    } finally {
      setCreating(false);
    }
  };

  const handleEditStudent = async () => {
    if (!selectedStudent || !formData.name) return;
    // Atualiza somente campos existentes na tabela profiles
    try {
      await profilesService.updateProfile(selectedStudent.id, {
        display_name: formData.name,
      });
    } catch (err: any) {
      console.warn('Falha ao atualizar perfil (display_name):', err);
    }

    // Se uma nova senha foi informada e é válida, atualiza via Mock Server ou Edge Function
    try {
      if (formData.password && validatePassword(formData.password)) {
        const useMock = String(import.meta.env.VITE_USE_MOCK_SERVER || '').toLowerCase() === 'true';
        const mockUrl = (import.meta.env.VITE_MOCK_SERVER_URL as string) || 'http://localhost:4000';
        if (useMock) {
          const resp = await fetch(`${mockUrl}/api/admin/update-student`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: selectedStudent.id, password: formData.password, name: formData.name, actorId: user?.id }),
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({ error: 'Falha ao atualizar via mock' }));
            throw new Error(err?.error || `Mock server error: ${resp.status}`);
          }
        } else {
          const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData?.session?.access_token;
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'apikey': anonKey,
          };
          if (token) headers['Authorization'] = `Bearer ${token}`;
          const { error: updErr } = await supabase.functions.invoke('update-student', {
            body: { userId: selectedStudent.id, password: formData.password, name: formData.name, actorId: user?.id || null },
            headers,
          } as any);
          if (updErr) {
            throw new Error((updErr as any)?.message || 'Falha ao atualizar senha');
          }
        }
      }
    } catch (err: any) {
      console.warn('Falha ao atualizar senha via Edge Function:', err?.message || err);
    }

    // atualizar atribuições no Supabase
    await studentOfferService.setAssignments(selectedStudent.id, formData.offerIds, user?.id || 'admin');
    const assignRows = await studentOffersService.getAssignments();
    const map: AssignmentMap = {};
    (assignRows || []).forEach((row: any) => {
      const sid = row.user_id;
      map[sid] = map[sid] || [];
      map[sid].push(row.offer_id);
    });
    setAssignments(map);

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
    setShowEditModal(false);
    setSelectedStudent(null);
    setFormData({ name: '', email: '', phone: '', status: 'active', password: '', offerIds: [] });
  };

  const handleDeleteStudent = (studentId: string) => {
    setConfirmState({
      open: true,
      title: 'Excluir Aluno',
      message: 'Tem certeza que deseja excluir este aluno? Esta operação é permanente e removerá o usuário e seus vínculos.',
      onConfirm: () => {
        setConfirmState({ ...confirmState, open: false });
        (async () => {
          try {
            // Produção: chamar Edge Function diretamente
            const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
            const { data: sessionData } = await supabase.auth.getSession();
            const token = sessionData?.session?.access_token;
            const headers: Record<string, string> = {
              'Content-Type': 'application/json',
              'apikey': anonKey,
            };
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
            const resp = await fetch(`${supabaseUrl}/functions/v1/delete-student`, {
              method: 'POST',
              headers,
              body: JSON.stringify({ userId: studentId, actorId: user?.id || null }),
            });
            const payload = await resp.json().catch(() => ({} as any));
            if (!resp.ok) {
              const msg = payload?.error || `Falha na Edge (${resp.status})`;
              logger.log('error', 'admin.deleteStudent', 'Erro ao excluir aluno', { error: msg, status: resp.status });
              setCreateError('Erro ao excluir aluno: ' + msg);
              return;
            }
            auditService.log('admin_delete_student', { userId: user?.id, notes: `Aluno ${studentId} excluído (edge)` });
            logger.log('info', 'admin.deleteStudent', 'Aluno excluído', { studentId });

            // Recarregar lista de estudantes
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
          } catch (err: any) {
            logger.log('error', 'admin.deleteStudent', 'Erro ao excluir aluno', { error: err?.message });
            setCreateError('Erro ao excluir aluno: ' + (err?.message || 'Erro desconhecido'));
          }
        })();
      }
    });
  };

  const openEditModal = (student: Student) => {
    setSelectedStudent(student);
    setFormData({
      name: student.name,
      email: student.email,
      phone: student.phone,
      status: student.status,
      password: '',
      offerIds: assignments[student.id] || []
    });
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
      {syncNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2 rounded">
          {syncNotice}
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Alunos</h1>
          <p className="text-gray-600">Adicione, edite e gerencie todos os alunos da plataforma</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition"
        >
          <Plus size={20} />
          Novo Aluno
        </button>
      </div>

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

      {/* Stats (compact premium) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-blue-600" size={20} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{students.length}</h3>
          <p className="text-gray-600 text-sm">Total de Alunos</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-green-600" size={20} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {students.filter(s => s.status === 'active').length}
          </h3>
          <p className="text-gray-600 text-sm">Alunos Ativos</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-purple-600" size={20} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {students.filter(s => s.status === 'inactive').length}
          </h3>
          <p className="text-gray-600 text-sm">Inativos</p>
        </div>
        <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-orange-600" size={20} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">0%</h3>
          <p className="text-gray-600 text-sm">Progresso Médio</p>
        </div>
      </div>

      {/* Filters (compact premium) */}
      <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar alunos..."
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

      {/* Students Table (compact premium) */}
      <div className="bg-white/95 rounded-lg border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Aluno</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Contato</th>
                {/* Removido: Cursos e Progresso */}
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Status</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Ofertas</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Data</th>
                <th className="text-left py-3 px-6 text-sm font-medium text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-purple-600 font-bold">
                          {student.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{student.name}</p>
                        <p className="text-sm text-gray-600">ID: {student.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail size={14} className="text-gray-400" />
                        <span className="text-gray-700">{student.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone size={14} className="text-gray-400" />
                        <span className="text-gray-700">{student.phone}</span>
                      </div>
                    </div>
                  </td>
                  {/* Removido: Cursos e Progresso */}
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      student.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : student.status === 'inactive'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {student.status === 'active' ? 'Ativo' : student.status === 'inactive' ? 'Inativo' : 'Suspenso'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-700">
                    {(assignments[student.id] || []).length} atribuída(s)
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-700">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-gray-400" />
                      <span>{new Date(student.joinedAt).toLocaleDateString('pt-BR')}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(student)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Editar"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteStudent(student.id)}
                        className="text-red-600 hover:text-red-800"
                        title="Inativar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredStudents.length === 0 && (
          <div className="text-center py-12">
            <Users size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Nenhum aluno encontrado</p>
          </div>
        )}
      </div>

      {/* Create Student Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Novo Aluno</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Nome do aluno"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="email@exemplo.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Senha</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Defina a senha do aluno"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Telefone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                  <option value="suspended">Suspenso</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Atribuir Ofertas</label>
                <div className="grid grid-cols-1 gap-2">
                  {offers.length === 0 && (
                    <p className="text-sm text-gray-500">Nenhuma oferta cadastrada. Crie ofertas em Admin &gt; Ofertas.</p>
                  )}
                  {offers.map(o => (
                    <label key={o.id} className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={formData.offerIds.includes(o.id)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => ({
                            ...prev,
                            offerIds: checked
                              ? [...prev.offerIds, o.id]
                              : prev.offerIds.filter(id => id !== o.id)
                          }));
                        }}
                      />
                      {o.name}
                    </label>
                  ))}
                </div>
              </div>
              {createError && (
                <div className="p-3 rounded bg-red-50 text-red-700 text-sm">{createError}</div>
              )}
              {createSuccess && (
                <div className="p-3 rounded bg-green-50 text-green-700 text-sm flex items-center gap-2">
                  <Check size={16} /> {createSuccess}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateStudent}
                  disabled={creating}
                  className={`px-4 py-2 rounded-lg transition text-white ${creating ? 'bg-gray-400' : 'bg-purple-600 hover:bg-purple-700'}`}
                >
                  {creating ? 'Criando…' : 'Criar Aluno'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Editar Aluno</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Nome</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Nome do aluno"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="email@exemplo.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Senha (opcional)</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="Defina uma nova senha"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Telefone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
                >
                  <option value="active">Ativo</option>
                  <option value="inactive">Inativo</option>
                  <option value="suspended">Suspenso</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Atribuir Ofertas</label>
                <div className="grid grid-cols-1 gap-2">
                  {offers.length === 0 && (
                    <p className="text-sm text-gray-500">Nenhuma oferta cadastrada. Crie ofertas em Admin &gt; Ofertas.</p>
                  )}
                  {offers.map(o => (
                    <label key={o.id} className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={formData.offerIds.includes(o.id)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => ({
                            ...prev,
                            offerIds: checked
                              ? [...prev.offerIds, o.id]
                              : prev.offerIds.filter(id => id !== o.id)
                          }));
                        }}
                      />
                      {o.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleEditStudent}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};