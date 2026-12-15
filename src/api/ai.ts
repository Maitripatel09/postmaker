import API from './api';
import type { AppLanguage } from '../Home/templates';

export type AiGenerationMode =
  | 'text_to_image'
  | 'text_to_video'
  | 'image_to_video';

export interface AiCapabilities {
  textToImage: boolean;
  textToVideo: boolean;
  imageToVideo: boolean;
  cloudinaryConfigured: boolean;
  imageProvider: string | null;
  videoProvider: string | null;
}

export interface AiGenerationRecord {
  _id: string;
  scope: 'user' | 'admin_bulk';
  mode: AiGenerationMode;
  prompt: string;
  category: string;
  language: AppLanguage;
  sourceImageUrl?: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  thumbnailUrl?: string;
  watermarked?: boolean;
  provider?: string;
  status: 'pending' | 'completed' | 'failed';
  errorMessage?: string;
  templateId?: string;
  createdAt?: string;
}

export interface AiGenerateResponse {
  success: boolean;
  generation: AiGenerationRecord;
  watermarked: boolean;
}

export interface AiHistoryResponse {
  success: boolean;
  items: AiGenerationRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getAiCapabilities(): Promise<AiCapabilities> {
  const response = await API.get('/api/ai/capabilities');
  const data = response.data?.capabilities ?? response.data?.data ?? {};
  return {
    textToImage: Boolean(data.textToImage),
    textToVideo: Boolean(data.textToVideo),
    imageToVideo: Boolean(data.imageToVideo),
    cloudinaryConfigured: Boolean(data.cloudinaryConfigured),
    imageProvider: data.imageProvider ?? null,
    videoProvider: data.videoProvider ?? null,
  };
}

export async function generateAiTextToImage(payload: {
  prompt: string;
  category: string;
  language?: AppLanguage;
  saveToTemplates?: boolean;
}): Promise<AiGenerateResponse> {
  const response = await API.post<AiGenerateResponse>(
    '/api/ai/text-to-image',
    payload,
    { timeout: 120000 },
  );
  return response.data;
}

export async function generateAiTextToVideo(payload: {
  prompt: string;
  category: string;
  language?: AppLanguage;
  saveToTemplates?: boolean;
}): Promise<AiGenerateResponse> {
  const response = await API.post<AiGenerateResponse>(
    '/api/ai/text-to-video',
    payload,
    { timeout: 240000 },
  );
  return response.data;
}

export async function generateAiImageToVideo(payload: {
  imageUrl?: string;
  imageBase64?: string;
  prompt?: string;
  category: string;
  language?: AppLanguage;
  saveToTemplates?: boolean;
}): Promise<AiGenerateResponse> {
  const response = await API.post<AiGenerateResponse>(
    '/api/ai/image-to-video',
    payload,
    { timeout: 240000 },
  );
  return response.data;
}

export async function getAiHistory(params: {
  page?: number;
  limit?: number;
  mode?: AiGenerationMode;
  mediaType?: 'image' | 'video';
} = {}): Promise<AiHistoryResponse> {
  const response = await API.get<AiHistoryResponse>('/api/ai/history', {
    params,
  });
  return response.data;
}

export async function deleteAiHistoryItem(id: string): Promise<void> {
  await API.delete(`/api/ai/history/${encodeURIComponent(id)}`);
}

export async function adminBulkGenerateTemplates(
  adminKey: string,
  items: Array<{
    mode: AiGenerationMode;
    prompt: string;
    title?: string;
    category: string;
    subCategory?: string;
    language?: AppLanguage;
    imageUrl?: string;
    tags?: string[];
  }>,
) {
  const response = await API.post(
    '/api/ai/admin/bulk-generate',
    { items },
    {
      headers: { 'x-template-admin-key': adminKey },
      timeout: 300000,
    },
  );
  return response.data;
}
