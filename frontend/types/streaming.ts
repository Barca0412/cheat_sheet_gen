// Streaming event types for real-time processing dashboard

export type AgentType = 'vision' | 'logic' | 'layout';
export type StreamEventType = 'log' | 'phase' | 'stat_update' | 'block_preview' | 'file_progress' | 'result' | 'error';

export interface LogEvent {
  type: 'log';
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export interface PhaseEvent {
  type: 'phase';
  agent: AgentType;
  status: 'started' | 'completed';
}

export interface StatUpdateEvent {
  type: 'stat_update';
  key: string;  // pages_scanned, formulas_detected, chunks_embedded, blocks_generated, exam_refs
  value: number;
  delta: number;
}

export interface BlockPreviewEvent {
  type: 'block_preview';
  block_type: string;
  title: string;
  priority: string;
}

export interface FileProgressEvent {
  type: 'file_progress';
  filename: string;
  source_type: 'slides' | 'exams' | 'notes';
  status: 'pending' | 'processing' | 'completed' | 'error';
  pages: number;
  formulas: number;
}

export interface ResultEvent {
  type: 'result';
  data: any;  // CheatsheetProject
}

export interface DeltaResultEvent {
  type: 'delta_result';
  new_blocks: any[];  // ContentBlock[]
  new_abbreviations: Record<string, string>;
}

export interface ErrorEvent {
  type: 'error';
  message: string;
  details?: string;
}

export type StreamEvent = 
  | LogEvent 
  | PhaseEvent 
  | StatUpdateEvent 
  | BlockPreviewEvent 
  | FileProgressEvent 
  | ResultEvent 
  | DeltaResultEvent
  | ErrorEvent;

// Dashboard state
export interface ProcessingStats {
  pages_scanned: number;
  formulas_detected: number;
  chunks_embedded: number;
  blocks_generated: number;
  exam_refs: number;
}

export interface FileStatus {
  filename: string;
  source_type: 'slides' | 'exams' | 'notes';
  status: 'pending' | 'processing' | 'completed' | 'error';
  pages: number;
  formulas: number;
}

export interface GhostBlock {
  id: string;
  block_type: string;
  title: string;
  priority: string;
}
