import axios from 'axios';
import type { 
  CheatsheetProject, 
  HealthResponse, 
  ConcisenessLevel,
  OverflowAnalysis,
  CompressionActionRequest
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 1 minute default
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
      timeout: 300000, // 5 minutes for large PDFs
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

  /**
   * Parse multiple categorized PDFs
   */
  async parseMultiPDFs(
    files: {
      slides: File[];
      exams: File[];
      notes: File[];
    },
    concisenessLevel: ConcisenessLevel = 'telegraphic'
  ): Promise<CheatsheetProject> {
    const formData = new FormData();
    
    files.slides.forEach((f) => formData.append('slides', f));
    files.exams.forEach((f) => formData.append('exams', f));
    files.notes.forEach((f) => formData.append('notes', f));
    formData.append('conciseness_level', concisenessLevel);

    const response = await api.post<CheatsheetProject>('/parse-multi', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 600000, // 10 minutes for multiple large files
    });

    return response.data;
  },

  /**
   * Analyze overflow and get compression suggestions
   */
  async analyzeOverflow(project: CheatsheetProject): Promise<OverflowAnalysis> {
    const response = await api.post<OverflowAnalysis>('/analyze-overflow', project);
    return response.data;
  },

  /**
   * Apply compression actions to blocks
   */
  async applyCompression(
    project: CheatsheetProject,
    actions: CompressionActionRequest[]
  ): Promise<CheatsheetProject> {
    const response = await api.post<CheatsheetProject>('/apply-compression', {
      project,
      actions,
    });
    return response.data;
  },

  /**
   * Export project to PDF
   */
  async exportPDF(project: CheatsheetProject): Promise<Blob> {
    const response = await api.post('/export-pdf', project, {
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Preview LaTeX source
   */
  async previewLatex(project: CheatsheetProject): Promise<string> {
    const response = await api.post('/preview-latex', project);
    return response.data;
  },
};

export default api;
