import { supabase } from '../lib/supabase';

// Tipos de buckets que vamos usar
export type StorageBucket = 
  | 'avatars'
  | 'course-thumbnails'
  | 'module-images'
  | 'lesson-materials'
  | 'creative-files'
  | 'offer-attachments'
  | 'logos';

// Interface para metadados de upload
export interface UploadMetadata {
  contentType?: string;
  cacheControl?: string;
  metadata?: Record<string, any>;
}

// Interface para resultado de upload
export interface UploadResult {
  path: string;
  fullPath: string;
  publicUrl?: string;
}

// Classe para gerenciar operações de Storage
export class StorageService {
  // Validação de arquivo por bucket
  private validateFileForBucket(bucketName: StorageBucket, file: File) {
    const allowed = this.getAllowedMimeTypes(bucketName);
    const type = file.type || '';
    const isAllowed = allowed.includes('*/*') || allowed.includes(type);
    if (!isAllowed) {
      throw new Error(`Formato inválido para '${bucketName}'. Tipos permitidos: ${allowed.join(', ')}`);
    }
    // Limites simples de tamanho (imagens até 10MB; outros 50MB)
    const isImage = /^image\//.test(type);
    const maxBytes = isImage ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error(`Arquivo muito grande. Limite: ${isImage ? '10MB' : '50MB'}`);
    }
  }
  // Garantir que o bucket existe
  async ensureBucket(bucketName: StorageBucket): Promise<void> {
    if (bucketName !== 'lesson-materials') return;
    try {
      // Invoca função edge admin-only para garantir/criar o bucket
      const { data, error } = await (supabase as any).functions.invoke('ensure-lesson-materials-bucket', {
        body: { ensure: bucketName }
      });
      if (error) {
        // Não bloqueia o fluxo: apenas registra e segue (fallbacks tratarão)
        console.warn('Falha ao garantir bucket via função edge:', error.message || error);
      } else {
        if (data?.ensured) {
          console.info(`Bucket '${bucketName}' garantido:`, data);
        }
      }
    } catch (e: any) {
      console.warn('Erro ao invocar função ensure-lesson-materials-bucket:', e?.message || e);
    }
  }

  // Obter tipos MIME permitidos por bucket
  private getAllowedMimeTypes(bucketName: StorageBucket): string[] {
    switch (bucketName) {
      case 'avatars':
        return ['image/jpeg', 'image/png', 'image/webp'];
      case 'course-thumbnails':
        return ['image/jpeg', 'image/png', 'image/webp'];
      case 'module-images':
        return ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
      case 'lesson-materials':
        return ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      case 'creative-files':
        return ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip', 'text/plain'];
      case 'offer-attachments':
        return ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/zip'];
      default:
        return ['*/*'];
    }
  }

  // Fazer upload de arquivo
  async uploadFile(
    bucketName: StorageBucket,
    filePath: string,
    file: File,
    metadata?: UploadMetadata
  ): Promise<UploadResult> {
    try {
      // Garantir que o bucket existe
      await this.ensureBucket(bucketName);

      // Validação de tipo/tamanho
      this.validateFileForBucket(bucketName, file);

      // Fazer upload
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, {
          contentType: metadata?.contentType || file.type,
          cacheControl: metadata?.cacheControl || '3600',
          metadata: metadata?.metadata || {}
        });

      if (error) {
        console.error('Erro no upload:', error);
        throw error;
      }

      // Obter URL pública se o bucket for público
      let publicUrl: string | undefined;
      if (bucketName !== 'lesson-materials') {
        const { data: { publicUrl: url } } = supabase.storage
          .from(bucketName)
          .getPublicUrl(data.path);
        publicUrl = url;
      }

      return {
        path: data.path,
        fullPath: data.fullPath || data.path,
        publicUrl
      };
    } catch (error) {
      console.error('Erro no upload de arquivo:', error);
      throw error;
    }
  }

  // Fazer upload de arquivo com progresso
  async uploadFileWithProgress(
    bucketName: StorageBucket,
    filePath: string,
    file: File,
    onProgress?: (progress: number) => void,
    metadata?: UploadMetadata
  ): Promise<UploadResult> {
    try {
      await this.ensureBucket(bucketName);

      return new Promise((resolve, reject) => {
        try {
          this.validateFileForBucket(bucketName, file);
        } catch (valErr) {
          reject(valErr);
          return;
        }
        const uploadPromise = supabase.storage
          .from(bucketName)
          .upload(filePath, file, {
            contentType: metadata?.contentType || file.type,
            cacheControl: metadata?.cacheControl || '3600',
            metadata: metadata?.metadata || {},
            upsert: true
          });

        uploadPromise.then(({ data, error }) => {
          if (error) {
            reject(error);
            return;
          }

          // Simular progresso (o Supabase não fornece progresso real de upload)
          let progress = 0;
          const interval = setInterval(() => {
            progress += Math.random() * 20;
            if (progress >= 100) {
              progress = 100;
              clearInterval(interval);
              
              let publicUrl: string | undefined;
              if (bucketName !== 'lesson-materials') {
                const { data: { publicUrl: url } } = supabase.storage
                  .from(bucketName)
                  .getPublicUrl(data.path);
                publicUrl = url;
              }

              resolve({
                path: data.path,
                fullPath: data.fullPath || data.path,
                publicUrl
              });
            }
            onProgress?.(progress);
          }, 100);
        }).catch(reject);
      });
    } catch (error) {
      console.error('Erro no upload com progresso:', error);
      throw error;
    }
  }

  // Fazer download de arquivo
  async downloadFile(bucketName: StorageBucket, filePath: string): Promise<Blob> {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .download(filePath);

      if (error) {
        console.error('Erro no download:', error);
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Erro no download de arquivo:', error);
      throw error;
    }
  }

  // Obter URL pública de arquivo
  getPublicUrl(bucketName: StorageBucket, filePath: string): string {
    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);
    
    return publicUrl;
  }

  // Obter URL assinada para arquivos privados
  async getSignedUrl(
    bucketName: StorageBucket, 
    filePath: string, 
    expiresIn: number = 3600
  ): Promise<string> {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(filePath, expiresIn);

      if (error) {
        console.error('Erro ao criar URL assinada:', error);
        throw error;
      }

      return data.signedUrl;
    } catch (error) {
      console.error('Erro ao obter URL assinada:', error);
      throw error;
    }
  }

  // Listar arquivos em um diretório
  async listFiles(
    bucketName: StorageBucket, 
    folderPath?: string, 
    search?: string
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .list(folderPath, {
          search,
          limit: 100,
          offset: 0
        });

      if (error) {
        console.error('Erro ao listar arquivos:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Erro ao listar arquivos:', error);
      throw error;
    }
  }

  // Deletar arquivo
  async deleteFile(bucketName: StorageBucket, filePath: string): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(bucketName)
        .remove([filePath]);

      if (error) {
        console.error('Erro ao deletar arquivo:', error);
        throw error;
      }
    } catch (error) {
      console.error('Erro ao deletar arquivo:', error);
      throw error;
    }
  }

  // Deletar múltiplos arquivos
  async deleteFiles(bucketName: StorageBucket, filePaths: string[]): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(bucketName)
        .remove(filePaths);

      if (error) {
        console.error('Erro ao deletar arquivos:', error);
        throw error;
      }
    } catch (error) {
      console.error('Erro ao deletar arquivos:', error);
      throw error;
    }
  }

  // Mover arquivo
  async moveFile(
    bucketName: StorageBucket,
    fromPath: string,
    toPath: string
  ): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(bucketName)
        .move(fromPath, toPath);

      if (error) {
        console.error('Erro ao mover arquivo:', error);
        throw error;
      }
    } catch (error) {
      console.error('Erro ao mover arquivo:', error);
      throw error;
    }
  }

  // Copiar arquivo
  async copyFile(
    bucketName: StorageBucket,
    fromPath: string,
    toPath: string
  ): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(bucketName)
        .copy(fromPath, toPath);

      if (error) {
        console.error('Erro ao copiar arquivo:', error);
        throw error;
      }
    } catch (error) {
      console.error('Erro ao copiar arquivo:', error);
      throw error;
    }
  }
}

// Instância global do serviço de Storage
export const storageService = new StorageService();

// Funções de conveniência para tipos específicos de upload
export const uploadAvatar = (userId: string, file: File): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}_${Date.now()}.${fileExt}`;
  // Cadeia de fallbacks: tenta buckets públicos conhecidos na sequência
  const candidates: StorageBucket[] = ['avatars', 'course-thumbnails', 'creative-files', 'offer-attachments', 'logos'];
  
  const tryUpload = async (index: number): Promise<UploadResult> => {
    if (index >= candidates.length) {
      // Fallback final: converter para base64 e armazenar como texto
      console.warn('Nenhum bucket disponível, usando fallback base64');
      return await fallbackToBase64(userId, file);
    }
    
    const bucket = candidates[index];
    const name = index === 0 ? fileName : `avatar_${userId}_${Date.now()}.${fileExt}`;
    
    try {
      // Validação focada em imagem
      const type = file.type || '';
      if (!/^image\/(jpeg|png|webp)$/i.test(type)) {
        throw new Error('Formato inválido. Use JPG, PNG ou WEBP');
      }
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Arquivo muito grande (máx. 10MB)');
      }
      
      // Tentar upload diretamente sem depender de ensureBucket
      try {
        return await storageService.uploadFile(bucket, name, file, {
          contentType: file.type,
          cacheControl: index === 0 ? undefined : '604800',
          metadata: { userId, uploadedAt: new Date().toISOString(), ...(index > 0 ? { fallbackFrom: candidates[index - 1] } : {}) }
        });
      } catch (uploadErr: any) {
        const uploadMsg = String((uploadErr && (uploadErr.message || uploadErr.error || uploadErr)) || '');
        if (/bucket\s*not\s*found|not\s*authorized|invalid\s*bucket/i.test(uploadMsg)) {
          console.warn(`Bucket '${bucket}' indisponível, tentando próximo…`);
          return await tryUpload(index + 1);
        }
        throw uploadErr;
      }
    } catch (err: any) {
      const msg = String((err && (err.message || err.error || err)) || '');
      if (/bucket\s*not\s*found|not\s*authorized|invalid\s*bucket/i.test(msg)) {
        console.warn(`Bucket '${bucket}' indisponível, tentando próximo…`);
        return await tryUpload(index + 1);
      }
      throw err;
    }
  };
  
  return tryUpload(0);
};

// Fallback para converter imagem em base64 quando nenhum bucket estiver disponível
async function fallbackToBase64(userId: string, file: File): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = () => {
      const base64Data = reader.result as string;
      // Retorna um resultado simulado com a URL base64
      resolve({
        path: `base64_${userId}_${Date.now()}`,
        fullPath: `base64_${userId}_${Date.now()}`,
        publicUrl: base64Data
      });
    };
    
    reader.onerror = () => {
      reject(new Error('Falha ao converter imagem para base64'));
    };
    
    reader.readAsDataURL(file);
  });
}

export const uploadCourseThumbnail = (courseId: string, file: File): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `course_${courseId}_${Date.now()}.${fileExt}`;
  return storageService.uploadFile('course-thumbnails', fileName, file, {
    contentType: file.type,
    cacheControl: '604800',
    metadata: { courseId, uploadedAt: new Date().toISOString() }
  });
};

// Upload de imagem de módulo com cache agressivo
export const uploadModuleImage = (ownerId: string, file: File): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `module_${safeOwner}_${Date.now()}.${fileExt}`;
  // Usa bucket existente e público para evitar erro de criação com chave anônima
  return storageService.uploadFile('course-thumbnails', fileName, file, {
    contentType: file.type,
    cacheControl: '604800',
    metadata: { ownerId: safeOwner, uploadedAt: new Date().toISOString() }
  });
};

export const uploadLessonMaterial = (
  lessonId: string, 
  file: File, 
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `lesson_${lessonId}_${Date.now()}.${fileExt}`;
  // Tenta enviar para 'lesson-materials'; se o bucket não existir, usa fallback 'creative-files'
  return storageService.uploadFileWithProgress('lesson-materials', fileName, file, onProgress, {
    contentType: file.type,
    metadata: { lessonId, uploadedAt: new Date().toISOString() }
  }).catch(async (err) => {
    const msg = String((err && (err.message || err.error || err)) || '');
    const isBucketMissing = /bucket\s*not\s*found/i.test(msg);
    if (!isBucketMissing) throw err;
    console.warn("Bucket 'lesson-materials' ausente, usando fallback 'creative-files'.");
    try {
      return await storageService.uploadFileWithProgress('creative-files', fileName, file, onProgress, {
        contentType: file.type,
        metadata: { lessonId, uploadedAt: new Date().toISOString(), fallbackFrom: 'lesson-materials' }
      });
    } catch (err2: any) {
      const msg2 = String((err2 && (err2.message || err2.error || err2)) || '');
      if (/bucket\s*not\s*found/i.test(msg2)) {
        console.warn("Bucket 'creative-files' ausente, tentando 'offer-attachments'.");
        try {
          return await storageService.uploadFileWithProgress('offer-attachments', fileName, file, onProgress, {
            contentType: file.type,
            metadata: { lessonId, uploadedAt: new Date().toISOString(), fallbackFrom: 'creative-files' }
          });
        } catch (err3: any) {
          const msg3 = String((err3 && (err3.message || err3.error || err3)) || '');
          if (/bucket\s*not\s*found/i.test(msg3)) {
            console.warn("Bucket 'offer-attachments' ausente, tentando 'course-thumbnails'.");
            return await storageService.uploadFileWithProgress('course-thumbnails', fileName, file, onProgress, {
              contentType: file.type,
              metadata: { lessonId, uploadedAt: new Date().toISOString(), fallbackFrom: 'offer-attachments' }
            });
          }
          throw err3;
        }
      }
      throw err2;
    }
  });
};

export const uploadCreativeFile = (
  creativeId: string, 
  file: File, 
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `creative_${creativeId}_${Date.now()}.${fileExt}`;
  return storageService.uploadFileWithProgress('creative-files', fileName, file, onProgress, {
    contentType: file.type,
    metadata: { creativeId, uploadedAt: new Date().toISOString() }
  });
};

export const uploadOfferAttachment = (
  offerId: string, 
  file: File
): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `offer_${offerId}_${Date.now()}.${fileExt}`;
  return storageService.uploadFile('offer-attachments', fileName, file, {
    contentType: file.type,
    metadata: { offerId, uploadedAt: new Date().toISOString() }
  });
};

export const uploadLogo = (file: File): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `logo_${Date.now()}.${fileExt}`;
  return storageService.uploadFile('logos', fileName, file, {
    contentType: file.type,
    metadata: { uploadedAt: new Date().toISOString() }
  });
};