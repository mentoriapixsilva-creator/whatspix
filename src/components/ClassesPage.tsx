import { GraduationCap, Play, Clock, User, Star } from 'lucide-react';
import { loadSharedCourses, SharedCourse } from '../services/dataServiceFixed';
import { useState, useEffect } from 'react';

export const ClassesPage = () => {
  const [classes, setClasses] = useState<SharedCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const coursesData = await loadSharedCourses();
        setClasses(coursesData || []);
      } catch (error) {
        console.error('Erro ao carregar cursos:', error);
        setClasses([]);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#25d366]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#075e54] to-[#128c7e] rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <GraduationCap size={32} />
          <h2 className="text-3xl font-bold">Aulas & Treinamentos</h2>
        </div>
        <p className="text-white/90 text-lg">
          Aprenda estratégias avançadas de WhatsApp Marketing
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map((classItem) => (
          <div
            key={classItem.id}
            className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition cursor-pointer"
          >
            <div className="relative">
              <img
                src={classItem.thumbnail}
                alt={classItem.title}
                className="w-full h-48 object-cover"
              />
              <div className="absolute top-4 right-4 bg-[#25d366] text-white p-3 rounded-full shadow-lg">
                <Play size={20} />
              </div>
              <div className="absolute bottom-4 left-4">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/90 text-gray-900">
                  {classItem.level}
                </span>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                {classItem.title}
              </h3>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                {classItem.description}
              </p>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1 text-sm">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" />
                  <span className="font-semibold">{classItem.rating}</span>
                  <span className="text-gray-500">({classItem.students})</span>
                </div>
                <span className="text-[#075e54] font-bold">{classItem.price}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
                <div className="flex items-center gap-2">
                  <User size={16} />
                  <span>{classItem.instructor}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock size={16} />
                  <span>{classItem.duration}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
