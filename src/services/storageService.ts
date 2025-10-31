import { supabase } from '../lib/supabase';

// Tipos de buckets que vamos usar
export type StorageBucket = 
  | 'avatars'
  | 'course-thumbnails'
  | 'lesson-materials'
  | 'creative-files'
  | 'offer-attachments';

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
  // Garantir que o bucket existe
  private async ensureBucket(bucketName: StorageBucket): Promise<void> {
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some(bucket => bucket.name === bucketName);
      
      if (!bucketExists) {
        const { error } = await supabase.storage.createBucket(bucketName, {
          public: bucketName !== 'lesson-materials', // Materiais de aula são privados
          fileSizeLimit: bucketName === 'creative-files' ? 50 * 1024 * 1024 : 10 * 1024 * 1024, // 50MB para criativos, 10MB para outros
          allowedMimeTypes: this.getAllowedMimeTypes(bucketName)
        });
        
        if (error) {
          console.error(`Erro ao criar bucket ${bucketName}:`, error);
          throw error;
        }
      }
    } catch (error) {
      console.error(`Erro ao verificar bucket ${bucketName}:`, error);
      throw error;
    }
  }

  // Obter tipos MIME permitidos por bucket
  private getAllowedMimeTypes(bucketName: StorageBucket): string[] {
    switch (bucketName) {
      case 'avatars':
        return ['image/jpeg', 'image/png', 'image/webp'];
      case 'course-thumbnails':
        return ['image/jpeg', 'image/png', 'image/webp'];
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
  return storageService.uploadFile('avatars', fileName, file, {
    contentType: file.type,
    metadata: { userId, uploadedAt: new Date().toISOString() }
  });
};

export const uploadCourseThumbnail = (courseId: string, file: File): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `course_${courseId}_${Date.now()}.${fileExt}`;
  return storageService.uploadFile('course-thumbnails', fileName, file, {
    contentType: file.type,
    metadata: { courseId, uploadedAt: new Date().toISOString() }
  });
};

export const uploadLessonMaterial = (
  lessonId: string, 
  file: File, 
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `lesson_${lessonId}_${Date.now()}.${fileExt}`;
  return storageService.uploadFileWithProgress('lesson-materials', fileName, file, onProgress, {
    contentType: file.type,
    metadata: { lessonId, uploadedAt: new Date().toISOString() }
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