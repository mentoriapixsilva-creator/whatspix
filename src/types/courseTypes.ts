export type Lesson = {
  id: number;
  title: string;
  videoUrl: string;
  embedHtml?: string;
  duration?: string;
  difficulty?: 'iniciante' | 'intermediario' | 'avancado';
  materials?: Array<{ id: number; name: string; url: string }>;
  published: boolean;
};

export type Module = {
  id: number;
  name: string;
  image: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
};