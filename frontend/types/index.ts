// TypeScript types matching backend Pydantic models

export type BlockType = "text" | "code" | "table" | "equation" | "list";
export type Priority = "high" | "medium" | "low";
export type ConcisenessLevel = "verbose" | "telegraphic";
export type PDFParser = "paddle" | "pymupdf";
export type LayoutColumns = 2 | 3 | 4;
export type FontSize = "small" | "medium" | "large";

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  priority: Priority;
  
  // For 'text' type
  content_markdown?: string;
  
  // For 'code' type
  code_language?: string;
  code_content?: string;
  
  // For 'table' type
  table_headers?: string[];
  table_rows?: string[][];
  
  // For 'equation' type
  latex_equation?: string;
  
  // For 'list' type
  list_items?: string[];
  
  // UI State
  is_flagged_for_deletion: boolean;
  suggestion_note?: string;
  isNew?: boolean; // For Supply Drop animation
}

export interface CheatsheetConfig {
  layout_columns: LayoutColumns;
  font_size: FontSize;
  conciseness_level: ConcisenessLevel;
}

export interface CheatsheetProject {
  project_id: string;
  title: string;
  config: CheatsheetConfig;
  blocks: ContentBlock[];
  abbreviation_map: Record<string, string>;
}

export interface ParseRequest {
  file: File;
  conciseness_level: ConcisenessLevel;
}

export interface HealthResponse {
  status: string;
  components: {
    api: string;
    llm_configured: boolean;
    model: string;
  };
}

// Overflow Analysis Types
export type CompressionAction = 'shorten' | 'convert_pseudocode' | 'delete' | 'abbreviate';

export interface HeightEstimate {
  block_id: string;
  block_title: string;
  block_type: BlockType;
  estimated_height: number;
  char_count: number;
  priority: Priority;
}

export interface CompressionSuggestion {
  block_id: string;
  block_title: string;
  action: CompressionAction;
  description: string;
  estimated_savings: number;
  priority: Priority;
}

export interface OverflowAnalysis {
  total_estimated_height: number;
  capacity: number;
  overflow_percentage: number;
  is_overflowing: boolean;
  block_heights: HeightEstimate[];
  suggestions: CompressionSuggestion[];
}

export interface CompressionActionRequest {
  block_id: string;
  action: CompressionAction;
}
