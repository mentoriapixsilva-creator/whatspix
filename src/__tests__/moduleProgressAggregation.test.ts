import { describe, it, expect } from 'vitest';
import { aggregateModuleProgress, LessonProgress } from '../services/progressService';

describe('Agregação de progresso do módulo', () => {
  it('calcula corretamente concluídas, em andamento e não iniciadas', () => {
    const lessons = [
      { id: 'l1' },
      { id: 'l2' },
      { id: 'l3' },
      { id: 'l4' },
    ];

    const progress: LessonProgress[] = [
      { user_id: 'u', lesson_id: 'l1', course_id: 'c', module_id: 'm', percentage: 100, completed: true, watch_time_seconds: 600, last_viewed_at: '2025-01-01T00:00:00Z', created_at: '2025-01-01T00:00:00Z' } as any,
      { user_id: 'u', lesson_id: 'l2', course_id: 'c', module_id: 'm', percentage: 30, completed: false, watch_time_seconds: 200, last_viewed_at: '2025-01-02T00:00:00Z', created_at: '2025-01-02T00:00:00Z' } as any,
      { user_id: 'u', lesson_id: 'l3', course_id: 'c', module_id: 'm', percentage: 0, completed: false, watch_time_seconds: 0, last_viewed_at: '2025-01-03T00:00:00Z', created_at: '2025-01-03T00:00:00Z' } as any,
    ];

    const summary = aggregateModuleProgress(lessons, progress);

    expect(summary.total_lessons).toBe(4);
    expect(summary.completed_lessons).toBe(1);
    expect(summary.in_progress_lessons).toBe(1);
    // l3 tem registro com 0% — conta como não iniciada
    // l4 não tem registro — também não iniciada
    expect(summary.not_started_lessons).toBe(2);
    expect(summary.progress_percentage).toBe(Math.round((1 / 4) * 100));
    expect(summary.total_watch_time).toBe(800);
    expect(summary.last_activity).toBe('2025-01-03T00:00:00Z');
  });
});