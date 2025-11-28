import axios from 'axios';
import type { 
  CheatsheetProject,
  ContentBlock,
  HealthResponse, 
  ConcisenessLevel,
  PDFParser,
  OverflowAnalysis,
  CompressionActionRequest
} from '@/types';
import type { StreamEvent, DeltaResultEvent } from '@/types/streaming';
import { getStoredSettings } from '@/components/SettingsModal';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 1 minute default
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to get API settings headers
function getAPIHeaders(): Record<string, string> {
  const settings = getStoredSettings();
  const headers: Record<string, string> = {};
  
  if (settings.useBuiltinKey) {
    headers['X-Use-Builtin-Key'] = 'true';
  } else if (settings.apiKey) {
    headers['X-OpenAI-Base-URL'] = settings.baseUrl;
    headers['X-OpenAI-API-Key'] = settings.apiKey;
  }
  
  headers['X-Model-Name'] = settings.modelName;
  
  return headers;
}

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
        ...getAPIHeaders(),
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
        ...getAPIHeaders(),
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

  /**
   * Parse multiple PDFs with real-time streaming progress
   * Uses native fetch for ReadableStream support
   */
  async parseMultiPDFsStream(
    files: {
      slides: File[];
      exams: File[];
      notes: File[];
    },
    concisenessLevel: ConcisenessLevel = 'telegraphic',
    onEvent: (event: StreamEvent) => void,
    useRag: boolean = true,
    pdfParser: PDFParser = 'paddle'
  ): Promise<CheatsheetProject | null> {
    const formData = new FormData();
    
    files.slides.forEach((f) => formData.append('slides', f));
    files.exams.forEach((f) => formData.append('exams', f));
    files.notes.forEach((f) => formData.append('notes', f));
    formData.append('conciseness_level', concisenessLevel);
    formData.append('use_rag', useRag ? 'true' : 'false');
    formData.append('pdf_parser', pdfParser);

    const settings = getStoredSettings();
    const headers: Record<string, string> = {};
    
    if (settings.useBuiltinKey) {
      headers['X-Use-Builtin-Key'] = 'true';
    } else if (settings.apiKey) {
      headers['X-OpenAI-Base-URL'] = settings.baseUrl;
      headers['X-OpenAI-API-Key'] = settings.apiKey;
    }
    headers['X-Model-Name'] = settings.modelName;

    const response = await fetch(`${API_BASE_URL}/parse-multi-stream`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Stream request failed: ${errorText}`);
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let result: CheatsheetProject | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        // Process all complete lines (keep last incomplete one in buffer)
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          try {
            const event = JSON.parse(line) as StreamEvent;
            onEvent(event);
            
            // Capture the final result
            if (event.type === 'result') {
              result = event.data as CheatsheetProject;
            }
          } catch (e) {
            console.error('Failed to parse event:', line, e);
          }
        }
        buffer = lines[lines.length - 1];
      }
      
      // Process any remaining data in buffer
      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer.trim()) as StreamEvent;
          onEvent(event);
          if (event.type === 'result') {
            result = event.data as CheatsheetProject;
          }
        } catch (e) {
          console.error('Failed to parse final buffer:', buffer, e);
        }
      }
    } finally {
      reader.releaseLock();
    }

    return result;
  },

  /**
   * Add files to an existing project (incremental upload)
   * Uses delta mode to return only new blocks
   */
  async addFilesToProject(
    projectId: string,
    files: {
      slides: File[];
      exams: File[];
      notes: File[];
    },
    concisenessLevel: ConcisenessLevel = 'telegraphic',
    pdfParser: PDFParser = 'paddle',
    existingBlockTitles: string[],
    onEvent: (event: StreamEvent) => void
  ): Promise<ContentBlock[]> {
    const formData = new FormData();
    
    files.slides.forEach((f) => formData.append('slides', f));
    files.exams.forEach((f) => formData.append('exams', f));
    files.notes.forEach((f) => formData.append('notes', f));
    formData.append('conciseness_level', concisenessLevel);
    formData.append('pdf_parser', pdfParser);
    formData.append('existing_block_titles', existingBlockTitles.join('|||'));

    const settings = getStoredSettings();
    const headers: Record<string, string> = {};
    
    if (settings.useBuiltinKey) {
      headers['X-Use-Builtin-Key'] = 'true';
    } else if (settings.apiKey) {
      headers['X-OpenAI-Base-URL'] = settings.baseUrl;
      headers['X-OpenAI-API-Key'] = settings.apiKey;
    }
    headers['X-Model-Name'] = settings.modelName;

    const response = await fetch(`${API_BASE_URL}/project/${projectId}/add-files-stream`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Stream request failed: ${errorText}`);
    }

    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let newBlocks: ContentBlock[] = [];

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          try {
            const event = JSON.parse(line) as StreamEvent;
            onEvent(event);
            
            // Capture the delta result
            if (event.type === 'delta_result') {
              const deltaEvent = event as DeltaResultEvent;
              newBlocks = deltaEvent.new_blocks as ContentBlock[];
            }
          } catch (e) {
            console.error('Failed to parse event:', line, e);
          }
        }
        buffer = lines[lines.length - 1];
      }
      
      // Process remaining buffer
      if (buffer.trim()) {
        try {
          const event = JSON.parse(buffer.trim()) as StreamEvent;
          onEvent(event);
          if (event.type === 'delta_result') {
            const deltaEvent = event as DeltaResultEvent;
            newBlocks = deltaEvent.new_blocks as ContentBlock[];
          }
        } catch (e) {
          console.error('Failed to parse final buffer:', buffer, e);
        }
      }
    } finally {
      reader.releaseLock();
    }

    return newBlocks;
  },
};

export default api;
