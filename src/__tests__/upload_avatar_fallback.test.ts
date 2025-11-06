import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as storage from '../services/storageService';

describe('uploadAvatar - fallback de buckets', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('tenta múltiplos buckets e faz upload com sucesso em fallback', async () => {
    const errNotFound = new Error('bucket not found');
    const spy = vi.spyOn(storage.storageService, 'uploadFile');
    // avatars -> erro
    spy.mockRejectedValueOnce(errNotFound);
    // course-thumbnails -> erro
    spy.mockRejectedValueOnce(errNotFound);
    // creative-files -> sucesso
    spy.mockResolvedValueOnce({
      path: 'avatar_u1.png',
      fullPath: 'avatar_u1.png',
      publicUrl: 'https://cdn.example/avatar_u1.png'
    });

    const file = new File([new Uint8Array([1,2,3])], 'photo.png', { type: 'image/png' });
    const res = await storage.uploadAvatar('u1', file);

    expect(res.publicUrl).toContain('https://');
    expect(spy).toHaveBeenCalledTimes(3);
  });
});