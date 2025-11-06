import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkPlus, Grid2X2, List } from 'lucide-react';
import { favoritesService, type SavedItem } from '../services/favoritesService';
import { loadSharedCourses } from '../services/dataService';
import { offerService } from '../services/offerService';

const SavedPage: React.FC = () => {
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterType, setFilterType] = useState<'all' | 'lessons' | 'offers' | 'modules'>('all');
  const [courses, setCourses] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const items = await favoritesService.getAll();
        setSavedItems(items);
      } catch {}

      try {
        const loadedOffers = await offerService.loadOffers?.();
        setOffers(loadedOffers ?? []);
      } catch {
        setOffers([]);
      }

      try {
        const cs = await loadSharedCourses();
        setCourses(cs ?? []);
      } catch {
        setCourses([]);
      }
    })();

    const onSaved = async () => {
      try {
        const items = await favoritesService.getAll();
        setSavedItems(items);
      } catch {}
    };
    window.addEventListener('savedItemsUpdated', onSaved as EventListener);
    return () => window.removeEventListener('savedItemsUpdated', onSaved as EventListener);
  }, []);

  const filtered = savedItems.filter((i) =>
    filterType === 'all'
      ? true
      : (filterType === 'lessons' && i.type === 'lesson') ||
        (filterType === 'offers' && i.type === 'offer') ||
        (filterType === 'modules' && i.type === 'module')
  );

  return (
    <div className="p-2 md:p-4 space-y-4 md:space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
            <BookmarkPlus size={22} />
            Salvos
          </h1>
          <div className="flex items-center gap-2">
            <button
              className={`p-2 rounded-md ${viewMode === 'grid' ? 'bg-gray-200' : 'bg-gray-100'}`}
              onClick={() => setViewMode('grid')}
            >
              <Grid2X2 size={18} />
            </button>
            <button
              className={`p-2 rounded-md ${viewMode === 'list' ? 'bg-gray-200' : 'bg-gray-100'}`}
              onClick={() => setViewMode('list')}
            >
              <List size={18} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'lessons', label: 'Aulas' },
            { id: 'offers', label: 'Ofertas' },
            { id: 'modules', label: 'Módulos' }
          ].map((f) => (
            <button
              key={f.id}
              className={`px-3 py-1 rounded-full text-sm ${filterType === (f.id as any) ? 'bg-[#25d366] text-white' : 'bg-gray-100 text-gray-700'}`}
              onClick={() => setFilterType(f.id as any)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <BookmarkPlus size={40} className="mx-auto opacity-50" />
            <p>Nenhum item salvo.</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4' : 'space-y-3'}>
            {filtered.map((item) => {
              let title = '';
              let link = '#';
              let typeLabel = item.type === 'lesson' ? 'Aula' : item.type === 'offer' ? 'Oferta' : 'Módulo';
              if (item.type === 'offer') {
                const off = offers.find((o) => o.id === (item as any).offerId);
                title = off?.title || 'Oferta';
                link = '/offers';
              } else if (item.type === 'lesson') {
                const course = courses.find((c: any) => c.id === (item as any).courseId);
                const module = course?.modules?.find((m: any) => m.lessons?.some((l: any) => l.id?.toString() === (item as any).lessonId));
                const lesson = module?.lessons?.find((l: any) => l.id?.toString() === (item as any).lessonId);
                title = lesson?.title || 'Aula';
                link = `/membros/curso/${(item as any).courseId}/modulo/${module?.id ?? 1}`;
              } else if (item.type === 'module') {
                const course = courses.find((c: any) => c.id === (item as any).courseId);
                const module = course?.modules?.find((m: any) => m.id === (item as any).moduleId);
                title = module?.title || 'Módulo';
                link = `/membros/curso/${(item as any).courseId}/modulo/${(item as any).moduleId}`;
              }

              return (
                <div key={item.id} className="border rounded-lg p-3 md:p-4 flex items-center justify-between hover:bg-gray-50 transition">
                  <div>
                    <p className="text-sm text-gray-500">{typeLabel}</p>
                    <h4 className="font-semibold text-gray-900">{title}</h4>
                    <Link to={link} className="text-xs text-[#128c7e] font-medium hover:underline">Abrir</Link>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="px-2 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 text-sm"
                      onClick={async () => {
                        try {
                          if (item.type === 'offer') {
                            await favoritesService.removeOffer((item as any).offerId);
                          } else if (item.type === 'lesson') {
                            await favoritesService.removeLesson((item as any).courseId, (item as any).lessonId);
                          } else {
                            await favoritesService.removeModule((item as any).courseId, (item as any).moduleId);
                          }
                          const items = await favoritesService.getAll();
                          setSavedItems(items);
                        } catch {}
                      }}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedPage;