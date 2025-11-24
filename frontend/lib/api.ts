import axios from 'axios';
import type { CheatsheetProject, HealthResponse, ConcisenessLevel } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // 2 minutes for LLM processing
  headers: {
    'Content-Type': 'application/json',
  },
});

export const cheatsheetApi = {
  /**
   * Health check
   */
  async health(): Promise<HealthResponse> {
    const response = await api.get<HealthResponse>('/health');
    return response.data;
  },

  /**
   * Parse PDF with LLM (real endpoint)
   */
  async parsePDF(
    file: File,
    concisenessLevel: ConcisenessLevel = 'telegraphic'
  ): Promise<CheatsheetProject> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('conciseness_level', concisenessLevel);

    const response = await api.post<CheatsheetProject>('/parse', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  /**
   * Parse PDF mock (instant, for testing)
   */
  async parsePDFMock(
    file: File,
    concisenessLevel: ConcisenessLevel = 'telegraphic'
  ): Promise<CheatsheetProject> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('conciseness_level', concisenessLevel);

    const response = await api.post<CheatsheetProject>('/parse-mock', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },
};

export default api;
